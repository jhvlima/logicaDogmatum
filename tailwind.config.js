/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './index.html',
    './prova.html',
    './terminalWeb.html',
    './motor.html',
    './src/js/**/*.js',
    './assets/conteudo.js',
  ],
  theme: {
    extend: {
      colors: {
        paper: '#f6f2e9',
        'paper-alt': '#ece5d5',
        sheet: '#fbf9f4',
        ink: '#17201c',
        'ink-muted': '#45524c',
        abbey: '#1e3a2f',
        'abbey-dark': '#132820',
        rubric: '#8f3a2b',
        gold: '#b88b35',
        marian: '#23435c',
        rule: '#cfc5b0',
        studio: '#131e19',
        'studio-rule': '#2a3d34',
        'studio-ink': '#f0ece1',
        'studio-muted': '#b8c4bc',
        'studio-code': '#9fe6c3',
      },
      fontFamily: {
        display: ['"Cormorant Garamond"', 'Georgia', '"Times New Roman"', 'serif'],
        reading: ['Newsreader', 'Georgia', '"Times New Roman"', 'serif'],
        ui: ['"Source Sans 3"', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', '"Cascadia Mono"', 'monospace'],
      },
    },
  },
  plugins: [],
};
