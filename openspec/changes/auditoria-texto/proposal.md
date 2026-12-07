# Auditoria dos textos para agentes (AUDIT-TXT)

Issue: https://github.com/ViniciusVRodrigues/monitor-rocky/issues/36

## Por quê
Pedido da pessoa em 2026-12-06: trocar por código, teste e lint todo texto para agentes que dá para conferir mecanicamente, e provar por experimento às cegas quais textos merecem ficar no contexto.

## O que muda
- Inventário dos textos lidos por agentes em `docs/auditoria-texto/inventario.md`.
- As regras checáveis do `CLAUDE.md` viram `test/regras-repo.test.js`.
- O `CLAUDE.md` fica só com o que nenhuma checagem pega.
- Experimento A/B/C (3 réplicas cada) com a regra de corte pré-registrada em `docs/auditoria-texto/pre-registro.md`; resultado e decisão em `docs/auditoria-texto/relatorio.md`.

## Fora do escopo
- A configuração global (`~/.claude`): o resultado do experimento vai para a coordenadora, sem apagar nada lá.
- Comportamento do monitor: nenhum código de produção muda.
