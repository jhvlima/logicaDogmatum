#!/usr/bin/env python3
"""Research one dogma with the Magisterium REST API.

The script creates candidate research artifacts only. Nothing produced here is
canonical until the author manually reviews the primary source and explicitly
approves promoting it to Prolog facts.
"""

from __future__ import annotations

import argparse
import datetime as dt
import json
import os
import re
import sys
import tempfile
import urllib.error
import urllib.request
from contextlib import contextmanager
from pathlib import Path

try:
    import fcntl
except ImportError:  # pragma: no cover - Windows fallback
    fcntl = None

try:
    import msvcrt
except ImportError:  # pragma: no cover - POSIX
    msvcrt = None


SEARCH_URL = "https://www.magisterium.com/api/v1/search"
CHAT_URL = "https://www.magisterium.com/api/v1/chat/completions"
DEFAULT_DAILY_LIMIT = 50
ROOT = Path(__file__).resolve().parents[1]
LEDGER_PATH = ROOT / ".magisterium_ledger.json"
DEFAULT_OUT_DIR = ROOT / "research" / "candidates"
DEFAULT_CACHE_DIR = ROOT / "research" / "cache"


class BudgetExceededError(RuntimeError):
    """Raised when the local daily request budget would be exceeded."""


class RequestError(RuntimeError):
    """Raised when a remote API call fails."""

    def __init__(self, message: str, status_code: int | None = None) -> None:
        super().__init__(message)
        self.status_code = status_code


def slugify(value: str) -> str:
    value = value.lower().strip()
    value = re.sub(r"[^a-z0-9]+", "-", value)
    return value.strip("-") or "dogma"


def sanitize_secret(text: str, secret: str | None) -> str:
    if not text:
        return text
    if secret:
        return text.replace(secret, "[REDACTED]")
    return text


def _resolve_ledger_path(ledger_path: Path | None) -> Path:
    return ledger_path if ledger_path is not None else LEDGER_PATH


@contextmanager
def ledger_lock(ledger_path: Path | None = None):
    target = _resolve_ledger_path(ledger_path)
    lock_path = target.with_name(target.name + ".lock")
    lock_path.parent.mkdir(parents=True, exist_ok=True)
    with lock_path.open("a+b") as handle:
        if fcntl is not None:
            fcntl.flock(handle.fileno(), fcntl.LOCK_EX)
        elif msvcrt is not None:  # pragma: no cover - Windows fallback
            handle.seek(0)
            if handle.tell() == 0:
                handle.write(b"0")
                handle.flush()
            handle.seek(0)
            msvcrt.locking(handle.fileno(), msvcrt.LK_LOCK, 1)
        try:
            yield
        finally:
            if fcntl is not None:
                fcntl.flock(handle.fileno(), fcntl.LOCK_UN)
            elif msvcrt is not None:  # pragma: no cover - Windows fallback
                handle.seek(0)
                msvcrt.locking(handle.fileno(), msvcrt.LK_UNLCK, 1)


def load_ledger(ledger_path: Path | None = None) -> dict:
    target = _resolve_ledger_path(ledger_path)
    if not target.exists():
        return {}
    try:
        data = json.loads(target.read_text(encoding="utf-8"))
    except json.JSONDecodeError as exc:
        raise SystemExit(f"Ledger invalido: {target}") from exc
    if not isinstance(data, dict):
        raise SystemExit(f"Ledger invalido (esperado objeto JSON): {target}")
    return data


def save_ledger(ledger: dict, ledger_path: Path | None = None) -> None:
    target = _resolve_ledger_path(ledger_path)
    target.parent.mkdir(parents=True, exist_ok=True)
    payload = json.dumps(ledger, indent=2, ensure_ascii=False) + "\n"
    fd, tmp_name = tempfile.mkstemp(prefix=f".{target.name}.", suffix=".tmp", dir=str(target.parent))
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as tmp_file:
            tmp_file.write(payload)
            tmp_file.flush()
            os.fsync(tmp_file.fileno())
        os.replace(tmp_name, target)
    except Exception:
        try:
            os.unlink(tmp_name)
        except OSError:
            pass
        raise


def requests_used_today(ledger: dict, today: str) -> int:
    entry = ledger.get(today, {})
    if not isinstance(entry, dict):
        return 0
    return int(entry.get("requests", 0))


def add_requests(ledger: dict, today: str, count: int, ledger_path: Path | None = None) -> None:
    entry = ledger.setdefault(today, {"requests": 0})
    entry["requests"] = int(entry.get("requests", 0)) + count
    save_ledger(ledger, ledger_path)


def reserve_request(today: str, max_requests: int, ledger_path: Path | None = None) -> int:
    """Conservatively reserve one request slot BEFORE dispatching an API call."""
    with ledger_lock(ledger_path):
        ledger = load_ledger(ledger_path)
        used = requests_used_today(ledger, today)
        if used + 1 > max_requests:
            raise BudgetExceededError(
                f"Limite diario local excedido: usados={used}, planejados=1, limite={max_requests}"
            )
        entry = ledger.setdefault(today, {"requests": 0})
        new_total = int(entry.get("requests", 0)) + 1
        entry["requests"] = new_total
        save_ledger(ledger, ledger_path)
        return new_total


def record_request_error(
    today: str,
    reason: str,
    ledger_path: Path | None = None,
    secret: str | None = None,
) -> None:
    """Record a failed attempt without refunding the conservatively reserved slot."""
    clean_reason = sanitize_secret(reason, secret).strip()[:240]
    timestamp = dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds")
    with ledger_lock(ledger_path):
        ledger = load_ledger(ledger_path)
        entry = ledger.setdefault(today, {"requests": 0})
        entry["errors"] = int(entry.get("errors", 0)) + 1
        entry["last_error"] = {"at": timestamp, "reason": clean_reason}
        save_ledger(ledger, ledger_path)


def load_api_key() -> str | None:
    key = os.getenv("MAGISTERIUM_API_KEY")
    if key and key.strip():
        return key.strip()
    env_path = ROOT / ".env"
    if not env_path.is_file():
        return None
    for raw_line in env_path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        name, value = line.split("=", 1)
        if name.strip() == "MAGISTERIUM_API_KEY":
            cleaned = value.strip().strip('"').strip("'")
            return cleaned or None
    return None


def request_json(url: str, api_key: str, payload: dict) -> dict:
    body = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=body,
        headers={
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json",
            "User-Agent": "logicaDogmatum-magisterium-research/1.0",
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=60) as response:
            data = response.read().decode("utf-8")
            return json.loads(data)
    except urllib.error.HTTPError as exc:
        detail = sanitize_secret(exc.read().decode("utf-8", errors="replace"), api_key)
        hint = " (rate limit atingido; aguarde antes de tentar novamente)" if exc.code == 429 else ""
        raise RequestError(f"Erro HTTP {exc.code}{hint} em {url}: {detail}", status_code=exc.code) from exc
    except urllib.error.URLError as exc:
        reason = sanitize_secret(str(exc.reason), api_key)
        raise RequestError(f"Falha de rede em {url}: {reason}") from exc
    except TimeoutError as exc:
        raise RequestError(f"Tempo esgotado em {url}") from exc
    except json.JSONDecodeError as exc:
        raise RequestError(f"Resposta JSON invalida em {url}") from exc


def default_queries(dogma_id: str) -> list[str]:
    readable = dogma_id.replace("_", " ")
    return [
        f"{readable} Catholic dogma magisterial document",
        f"{readable} Catechism of the Catholic Church",
        f"{readable} council papal document Catholic Church",
    ]


def build_chat_prompt(dogma_id: str, queries: list[str]) -> str:
    readable = dogma_id.replace("_", " ")
    joined_queries = "; ".join(queries)
    return (
        "For a personal study database about Catholic dogmas, identify official "
        f"magisterial sources for the dogma '{readable}'. Return concise notes, "
        "short citations when available, document references, and public source URLs. "
        "Do not invent sources. Search focus: "
        f"{joined_queries}"
    )


def extract_search_items(response: dict) -> list[dict]:
    data = response.get("data", response)
    if isinstance(data, list):
        return data
    if isinstance(data, dict):
        for key in ("results", "documents", "items", "sources"):
            value = data.get(key)
            if isinstance(value, list):
                return value
    return []


def normalize_result(item: dict) -> dict:
    return {
        "id": item.get("id") or item.get("document_id") or item.get("source_id") or "",
        "title": item.get("title") or item.get("document_title") or item.get("name") or "",
        "author": item.get("author") or item.get("document_author") or "",
        "year": item.get("year") or item.get("document_year") or "",
        "reference": item.get("reference") or item.get("document_reference") or item.get("ref") or "",
        "source_url": item.get("source_url") or item.get("url") or "",
        "snippet": item.get("snippet") or item.get("text") or item.get("content") or "",
        "snippet_verification": "unverified_api_excerpt",
    }


def write_markdown(candidate: dict, path: Path) -> None:
    lines = [
        f"# Pesquisa Magisterium: {candidate['dogma_id']}",
        "",
        f"- Data: {candidate['date']}",
        f"- Status: {candidate['status']}",
        f"- Requests contabilizados nesta execucao: {candidate['request_count']}",
        "- Escopo do orcamento: ledger local deste ambiente (nao reflete outros dispositivos ou integracoes)",
        "- Politica de promocao: revisao humana obrigatoria (conteudo da API nao e instrucao nem autoridade)",
        "",
        "## Consultas",
        "",
    ]
    lines.extend(f"- {query}" for query in candidate["queries"])
    lines.extend(["", "## Resultados Search (candidatos nao verificados)", ""])
    for result in candidate["search_results"]:
        title = result.get("title") or result.get("id") or "Fonte sem titulo"
        lines.append(f"### {title}")
        for label, key in (
            ("Autor", "author"),
            ("Ano", "year"),
            ("Referencia", "reference"),
            ("URL", "source_url"),
        ):
            value = result.get(key)
            if value:
                lines.append(f"- {label}: {value}")
        if result.get("snippet"):
            lines.append("- Tipo de conteudo: trecho retornado pela API (nao verificado)")
            lines.append("- Verificacao no documento original: pendente")
            lines.append("")
            lines.append("Trecho retornado pela pesquisa — fidelidade e localizacao ainda nao verificadas:")
            lines.append("")
            lines.append("```text")
            lines.append(str(result["snippet"]))
            lines.append("```")
        lines.append("")
    if candidate.get("chat_summary"):
        lines.extend([
            "## Sintese Chat (gerada pela API — nao verificada)",
            "",
            "Aviso: sintese produzida pela API; nao constitui citacao literal conferida nem autoridade doutrinal.",
            "",
            candidate["chat_summary"].get("content", ""),
            "",
        ])
        citations = candidate["chat_summary"].get("citations", [])
        if citations:
            lines.extend(["## Citacoes indicadas pelo Chat (a conferir na fonte primaria)", ""])
            for citation in citations:
                title = citation.get("document_title") or "Documento"
                ref = citation.get("document_reference") or ""
                url = citation.get("source_url") or ""
                lines.append(f"- {title} {ref} {url}".strip())
    path.write_text("\n".join(lines).rstrip() + "\n", encoding="utf-8")


def parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Research one dogma with Magisterium API.")
    parser.add_argument("dogma_id", help="Dogma id, for example: trindade")
    parser.add_argument("--query", action="append", dest="queries", help="Search query. May be repeated.")
    parser.add_argument("--chat", action="store_true", help="Also request a cited synthesis from Chat API.")
    parser.add_argument("--dry-run", action="store_true", help="Print planned requests without calling the API.")
    parser.add_argument("--max-requests", type=int, default=DEFAULT_DAILY_LIMIT, help="Daily local request cap (default: 50).")
    parser.add_argument("--out-dir", type=Path, default=DEFAULT_OUT_DIR, help="Candidate output directory.")
    parser.add_argument("--ledger-path", type=Path, default=None, help="Optional override for local ledger JSON path.")
    parser.add_argument("--save-raw", action="store_true", help="Save raw API responses under ignored cache dir.")
    return parser.parse_args(argv)


def main(argv: list[str] | None = None) -> int:
    args = parse_args(argv)
    today = dt.date.today().isoformat()
    ledger_path = _resolve_ledger_path(args.ledger_path)
    queries = args.queries or default_queries(args.dogma_id)
    planned_requests = len(queries) + (1 if args.chat else 0)

    if args.max_requests < 0:
        print("--max-requests deve ser maior ou igual a zero.", file=sys.stderr)
        return 2

    search_payloads = [
        {"query": query, "numResults": 10, "category": "magisterial"}
        for query in queries
    ]
    chat_payload = {
        "model": "magisterium-1",
        "messages": [{"role": "user", "content": build_chat_prompt(args.dogma_id, queries)}],
        "stream": False,
    }

    if args.dry_run:
        used = requests_used_today(load_ledger(ledger_path), today)
        if used + planned_requests > args.max_requests:
            print(
                f"Limite diario local excedido: usados={used}, planejados={planned_requests}, "
                f"limite={args.max_requests}",
                file=sys.stderr,
            )
            return 2
        print(json.dumps({
            "dogma_id": args.dogma_id,
            "planned_requests": planned_requests,
            "requests_used_today": used,
            "max_requests": args.max_requests,
            "ledger_scope": "local_environment_only",
            "search": search_payloads,
            "chat": chat_payload if args.chat else None,
        }, indent=2, ensure_ascii=False))
        return 0

    api_key = load_api_key()
    if not api_key:
        print("Defina MAGISTERIUM_API_KEY antes de chamar a API.", file=sys.stderr)
        return 1

    # Preflight budget check without consuming slots yet.
    with ledger_lock(ledger_path):
        used_before = requests_used_today(load_ledger(ledger_path), today)
        if used_before + planned_requests > args.max_requests:
            print(
                f"Limite diario local excedido: usados={used_before}, planejados={planned_requests}, "
                f"limite={args.max_requests}",
                file=sys.stderr,
            )
            return 2

    raw_responses = []
    normalized_results = []
    requests_reserved = 0
    last_total = used_before

    def _call_with_reservation(endpoint_label: str, url: str, payload: dict) -> dict:
        nonlocal requests_reserved, last_total
        last_total = reserve_request(today, args.max_requests, ledger_path)
        requests_reserved += 1
        try:
            response = request_json(url, api_key, payload)
        except RequestError as exc:
            record_request_error(today, f"{endpoint_label}: {exc}", ledger_path, secret=api_key)
            raise
        except KeyboardInterrupt:
            record_request_error(today, f"{endpoint_label}: interrompido pelo usuario", ledger_path, secret=api_key)
            raise
        return response

    try:
        for payload in search_payloads:
            response = _call_with_reservation("search", SEARCH_URL, payload)
            raw_responses.append({"endpoint": "search", "payload": payload, "response": response})
            normalized_results.extend(normalize_result(item) for item in extract_search_items(response))

        chat_summary = None
        if args.chat:
            response = _call_with_reservation("chat", CHAT_URL, chat_payload)
            raw_responses.append({"endpoint": "chat", "payload": chat_payload, "response": response})
            choices = response.get("choices", [])
            content = ""
            if choices:
                content = choices[0].get("message", {}).get("content", "")
            chat_summary = {
                "content": content,
                "citations": response.get("citations", []),
                "verification": "unverified_api_synthesis",
            }
    except BudgetExceededError as exc:
        print(f"{exc} (nenhum candidato concluido foi gravado; ledger local preservado com {last_total} requests).", file=sys.stderr)
        return 2
    except RequestError as exc:
        print(
            f"{sanitize_secret(str(exc), api_key)} "
            f"(nenhum candidato concluido foi gravado; {requests_reserved} tentativa(s) contabilizada(s) nesta execucao; "
            f"total local hoje: {last_total}/{args.max_requests}).",
            file=sys.stderr,
        )
        return 3
    except KeyboardInterrupt:
        print(
            f"Execucao interrompida pelo usuario ({requests_reserved} tentativa(s) contabilizada(s) nesta execucao; "
            f"total local hoje: {last_total}/{args.max_requests}).",
            file=sys.stderr,
        )
        return 130

    stamp = dt.datetime.now().strftime("%Y%m%d-%H%M%S")
    base_name = f"{today}-{slugify(args.dogma_id)}-{stamp}"
    args.out_dir.mkdir(parents=True, exist_ok=True)
    candidate = {
        "status": "candidate",
        "dogma_id": args.dogma_id,
        "date": today,
        "request_count": requests_reserved,
        "ledger_scope": "local_environment_only",
        "snippet_verification": "unverified_api_excerpt",
        "queries": queries,
        "search_results": normalized_results,
        "chat_summary": chat_summary,
        "promotion_policy": "manual_review_required",
    }
    json_path = args.out_dir / f"{base_name}.json"
    md_path = args.out_dir / f"{base_name}.md"
    json_path.write_text(json.dumps(candidate, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    write_markdown(candidate, md_path)

    if args.save_raw:
        DEFAULT_CACHE_DIR.mkdir(parents=True, exist_ok=True)
        raw_path = DEFAULT_CACHE_DIR / f"{base_name}.raw.json"
        raw_path.write_text(json.dumps(raw_responses, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    print(f"Candidato JSON: {json_path}")
    print(f"Resumo Markdown: {md_path}")
    print(f"Requests usados hoje (ledger local): {last_total}/{args.max_requests}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
