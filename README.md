# Clock Basic · Relógio Mundial & Suíte de Tempo 🕒

O **Clock Basic** nasceu como um projeto de estudo em HTML, CSS e JavaScript que exibia um relógio digital com o **horário de Brasília**. Nesta versão, ele foi modernizado para uma aplicação completa em **Angular 22**, mantendo o conceito original (e a paleta verde característica) e evoluindo para uma suíte de tempo com relógio analógico, relógios mundiais, cronômetro, temporizador e alarmes.

🔗 **Demo:** [https://clock-basic.vercel.app](https://clock-basic.vercel.app)

![Captura de tela do Clock Basic](docs/screenshot.png)

## ✨ Funcionalidades

- **Horário de Brasília**: relógio digital e analógico ao vivo, sempre no fuso `America/Sao_Paulo` (independente do fuso do dispositivo), com data por extenso, saudação conforme o período do dia, deslocamento UTC, dia do ano e semana ISO.
- **Formato 12h/24h**: alternância global, aplicada a todas as telas.
- **Relógios mundiais**: cartões com relógio analógico, horário, data, indicação de dia/noite, "ontem/amanhã" e diferença em relação a Brasília. Busca por cidade, país ou fuso (ignorando acentos), adição e remoção de cidades, com persistência no `localStorage`.
- **Cronômetro**: precisão de centésimos, com voltas e destaque da melhor e da pior volta.
- **Temporizador**: contagem regressiva com anel de progresso, predefinições (incluindo Pomodoro de 25 min), tempo personalizado via formulário reativo, pausa/continuação, "+1 minuto" e alerta sonoro ao terminar.
- **Alarmes**: criação com nome e repetição por dia da semana (dias úteis, fins de semana, todos os dias ou uma vez), ativação/desativação, próximo alarme, soneca de 5 minutos e persistência no `localStorage`. O alerta toca com a Web Audio API, sem arquivos externos.
- **Tema claro/escuro**: alternância persistida, respeitando a preferência do sistema na primeira visita.
- **Interface responsiva e acessível**: navegação por teclado, rótulos ARIA, link "pular para o conteúdo" e respeito a `prefers-reduced-motion`.
- **Sem chaves de API**: usa apenas `Intl.DateTimeFormat` e APIs do navegador.

## 🛠️ Stack

- [Angular 22](https://angular.dev) (22.3.4) com componentes standalone, Signals, novo control flow (`@if`/`@for`) e `inject()`
- Angular Router com rotas lazy-loaded
- Reactive Forms
- TypeScript em modo `strict`
- SCSS com design tokens e temas via `data-theme`
- ESLint com [angular-eslint](https://github.com/angular-eslint/angular-eslint)
- Vitest para testes unitários e de componentes
- GitHub Actions para CI (lint, testes e build)

## 📁 Estrutura de pastas

```
src/
├── app/
│   ├── core/
│   │   ├── data/          # Catálogo de fusos horários
│   │   ├── models/        # Tipos e interfaces
│   │   ├── services/      # Relógio global, preferências, relógios mundiais, alarmes, som, storage
│   │   └── utils/         # Funções puras de data/hora (Intl)
│   ├── features/
│   │   ├── brasilia/      # Relógio de Brasília (digital + analógico)
│   │   ├── world/         # Relógios mundiais
│   │   ├── stopwatch/     # Cronômetro
│   │   ├── timer/         # Temporizador
│   │   └── alarms/        # Alarmes
│   ├── shared/
│   │   └── analog-clock/  # Componente de relógio analógico em SVG
│   ├── app.routes.ts      # Rotas lazy
│   └── app.ts             # Layout (cabeçalho, navegação, tema, alerta de alarme)
├── index.html
└── styles.scss            # Tokens de tema e estilos globais
docs/
└── screenshot.png
```

## 🚀 Como executar

Pré-requisito: Node.js 22.22 ou superior.

```bash
# Instalar dependências
npm install

# Servidor de desenvolvimento (http://localhost:4200)
npm start

# Lint
npm run lint

# Testes (Vitest, sem modo watch)
npm test

# Build de produção (saída em dist/angular-clock-basic)
npm run build
```

## 📜 Histórico

O histórico do projeto original em JavaScript puro foi preservado. Os arquivos legados (`index.html`, `main.js`, `style.css` e `index.php`) continuam disponíveis nos commits anteriores.

## 👤 Autor

Desenvolvido por [Gustavo Godoy](https://github.com/Godoy94).
