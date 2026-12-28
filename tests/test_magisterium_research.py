#!/usr/bin/env python3
"""Unit tests for scripts/magisterium_research.py (no live API calls)."""

from __future__ import annotations

import datetime as dt
import io
import json
import sys
import tempfile
import threading
import unittest
from contextlib import redirect_stderr, redirect_stdout
from pathlib import Path
from unittest import mock

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))

import magisterium_research as mr  # noqa: E402


class MagisteriumResearchTests(unittest.TestCase):
    def test_partial_failure_preserves_ledger_count(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            tmp_path = Path(tmp)
            ledger_path = tmp_path / "ledger.json"
            out_dir = tmp_path / "candidates"
            today = dt.date.today().isoformat()

            calls = 0

            def fake_request(url: str, api_key: str, payload: dict) -> dict:
                nonlocal calls
                calls += 1
                if calls == 1:
                    return {"data": [{"title": "CIC", "ref": "253", "snippet": "Trecho 1"}]}
                raise mr.RequestError("Erro HTTP 429 (rate limit)", status_code=429)

            stderr = io.StringIO()
            with (
                mock.patch.object(mr, "load_api_key", return_value="fake-secret-key"),
                mock.patch.object(mr, "request_json", side_effect=fake_request),
                redirect_stderr(stderr),
            ):
                code = mr.main([
                    "trindade",
                    "--query", "q1",
                    "--query", "q2",
                    "--ledger-path", str(ledger_path),
                    "--out-dir", str(out_dir),
                ])

            self.assertNotEqual(code, 0)
            self.assertEqual(calls, 2)
            ledger = json.loads(ledger_path.read_text(encoding="utf-8"))
            self.assertEqual(ledger[today]["requests"], 2)
            self.assertEqual(ledger[today]["errors"], 1)
            self.assertFalse(out_dir.exists())

    def test_stops_before_exceeding_daily_limit(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            tmp_path = Path(tmp)
            ledger_path = tmp_path / "ledger.json"
            out_dir = tmp_path / "candidates"
            today = dt.date.today().isoformat()
            ledger_path.write_text(json.dumps({today: {"requests": 49}}) + "\n", encoding="utf-8")

            stderr = io.StringIO()
            with (
                mock.patch.object(mr, "load_api_key", return_value="fake-secret-key"),
                mock.patch.object(mr, "request_json") as mock_req,
                redirect_stderr(stderr),
            ):
                code = mr.main([
                    "trindade",
                    "--query", "q1",
                    "--query", "q2",
                    "--max-requests", "50",
                    "--ledger-path", str(ledger_path),
                    "--out-dir", str(out_dir),
                ])

            self.assertEqual(code, 2)
            mock_req.assert_not_called()
            ledger = json.loads(ledger_path.read_text(encoding="utf-8"))
            self.assertEqual(ledger[today]["requests"], 49)

    def test_concurrent_runs_preserve_budget(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            tmp_path = Path(tmp)
            ledger_path = tmp_path / "ledger.json"
            out_dir = tmp_path / "candidates"
            today = dt.date.today().isoformat()

            barrier = threading.Barrier(2)
            lock = threading.Lock()
            actual_calls = 0

            def fake_request(url: str, api_key: str, payload: dict) -> dict:
                nonlocal actual_calls
                with lock:
                    actual_calls += 1
                return {"data": [{"title": "Doc", "ref": "1", "snippet": "ok"}]}

            results: list[int] = []

            def worker(idx: int) -> None:
                barrier.wait()
                buf = io.StringIO()
                with redirect_stdout(buf), redirect_stderr(buf):
                    code = mr.main([
                        f"dogma_{idx}",
                        "--query", "q1",
                        "--query", "q2",
                        "--max-requests", "3",
                        "--ledger-path", str(ledger_path),
                        "--out-dir", str(out_dir),
                    ])
                with lock:
                    results.append(code)

            with (
                mock.patch.object(mr, "load_api_key", return_value="fake-secret-key"),
                mock.patch.object(mr, "request_json", side_effect=fake_request),
            ):
                t1 = threading.Thread(target=worker, args=(1,))
                t2 = threading.Thread(target=worker, args=(2,))
                t1.start()
                t2.start()
                t1.join()
                t2.join()

            ledger = json.loads(ledger_path.read_text(encoding="utf-8"))
            self.assertLessEqual(actual_calls, 3)
            self.assertEqual(ledger[today]["requests"], actual_calls)
            self.assertIn(2, results)

    def test_dry_run_does_not_call_api_or_modify_ledger(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            tmp_path = Path(tmp)
            ledger_path = tmp_path / "ledger.json"
            out_dir = tmp_path / "candidates"
            stdout = io.StringIO()

            with (
                mock.patch.object(mr, "request_json") as mock_req,
                redirect_stdout(stdout),
            ):
                code = mr.main([
                    "trindade",
                    "--query", "Trinity Catechism",
                    "--dry-run",
                    "--ledger-path", str(ledger_path),
                    "--out-dir", str(out_dir),
                ])

            self.assertEqual(code, 0)
            mock_req.assert_not_called()
            self.assertFalse(ledger_path.exists())
            self.assertFalse(out_dir.exists())
            data = json.loads(stdout.getvalue())
            self.assertEqual(data["planned_requests"], 1)
            self.assertEqual(data["ledger_scope"], "local_environment_only")

    def test_missing_api_key_fails_cleanly_without_leak_or_artifacts(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            tmp_path = Path(tmp)
            ledger_path = tmp_path / "ledger.json"
            out_dir = tmp_path / "candidates"
            stderr = io.StringIO()

            with (
                mock.patch.object(mr, "ROOT", tmp_path),
                mock.patch.dict(mr.os.environ, {}, clear=True),
                redirect_stderr(stderr),
            ):
                code = mr.main([
                    "trindade",
                    "--query", "q1",
                    "--ledger-path", str(ledger_path),
                    "--out-dir", str(out_dir),
                ])

            self.assertEqual(code, 1)
            self.assertFalse(ledger_path.exists())
            self.assertFalse(out_dir.exists())
            secret = "sk-super-secret-value"
            self.assertNotIn(secret, mr.sanitize_secret(f"bad key {secret}", secret))

    def test_markdown_marks_snippets_as_unverified_not_literal_quotes(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            md_path = Path(tmp) / "candidate.md"
            candidate = {
                "dogma_id": "trindade",
                "date": "2026-12-28",
                "status": "candidate",
                "request_count": 2,
                "queries": ["Trinity Catechism"],
                "search_results": [{
                    "title": "Catecismo",
                    "author": "Igreja Catolica",
                    "year": "1992",
                    "reference": "253",
                    "source_url": "https://www.vatican.va/",
                    "snippet": "A Trindade e una.",
                }],
                "chat_summary": {
                    "content": "Resumo gerado pela API.",
                    "citations": [{"document_title": "CCC", "document_reference": "253", "source_url": "https://www.vatican.va/"}],
                },
            }
            mr.write_markdown(candidate, md_path)
            content = md_path.read_text(encoding="utf-8")
            self.assertNotIn("\n> A Trindade e una.", content)
            self.assertIn("Trecho retornado pela pesquisa — fidelidade e localizacao ainda nao verificadas", content)
            self.assertIn("nao constitui citacao literal conferida", content)


if __name__ == "__main__":
    unittest.main()
