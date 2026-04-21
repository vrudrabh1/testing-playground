# testing-playground

A playground for building AI agents and skills for web testing using Claude + Playwright.

## Stack

- **Claude API** — decision-making brain
- **Playwright** — browser automation
- **Browser-Use** (optional) — high-level agent layer

## Structure

```
testing-playground/
├── agents/         # Agent definitions
├── skills/         # Reusable skills (click, fill, scrape, etc.)
├── tests/          # Test scenarios
└── examples/       # Sample agent runs
```

## Getting Started

```bash
npm install
cp .env.example .env   # add your ANTHROPIC_API_KEY
node examples/basic-agent.js
```
