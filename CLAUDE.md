# monitor-rocky

Babá eletrônica do Rocky (cachorro): ffmpeg grava câmera e microfone no Windows, detecta movimento e som e serve uma página vista de fora só pelo Tailscale Serve (nunca Funnel nem porta aberta). Repositório público.

- Node >= 20, ESM sem build, UI em `web/` com textos em pt-BR. `npm test` confere também as regras do repositório (`test/regras-repo.test.js`).
- Todo parâmetro vai para o `config.json` (o `config.local.json` sobrepõe e fica fora do git), nunca fixo no código.
- Specs em `openspec/` (uma change por cartão); quadro em `.claude/quadro.md`.
