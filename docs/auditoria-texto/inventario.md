# Inventário dos textos lidos por agentes (monitor-rocky, 2026-12-06)

Escopo: o que um agente lê neste repositório. O `~/.claude` global fica fora (cartão próprio). Tamanhos em bytes, na main de 2026-12-06 (`779a88d`).

Classes: **repete** (repete código, tipos ou config: apagar), **checável** (vira teste ou lint e só então sai do texto), **julgamento** (fica, curto), **fora** (não é instrução para agente ou é de outro dono).

## Arquivos

| Arquivo | Bytes | Quem lê | Classe |
|---|---:|---|---|
| `CLAUDE.md` | 1153 | todo agente, sempre (entra no prompt) | por frase, abaixo |
| `.claude/skills/openspec-apply-change/SKILL.md` | 5225 | só se a skill for chamada (a descrição entra no prompt) | gerado pelo `openspec init`; decide o experimento (A × B) |
| `.claude/skills/openspec-archive-change/SKILL.md` | 4581 | idem | idem |
| `.claude/skills/openspec-explore/SKILL.md` | 10829 | idem | idem |
| `.claude/skills/openspec-propose/SKILL.md` | 4866 | idem | idem |
| `.claude/commands/opsx/apply.md` | 5047 | só com `/opsx:apply` | idem (cópia quase igual da skill) |
| `.claude/commands/opsx/archive.md` | 5532 | só com `/opsx:archive` | idem |
| `.claude/commands/opsx/explore.md` | 6851 | só com `/opsx:explore` | idem |
| `.claude/commands/opsx/propose.md` | 4638 | só com `/opsx:propose` | idem |
| `openspec/specs/*/spec.md` (5 specs) | 30440 | quando o agente procura a regra de uma área | fora: spec do produto, obrigatória no fluxo OpenSpec; os cenários já têm teste em `test/` |
| `openspec/changes/` ativas (3) | 33465 | o cartão da change | fora: estado de trabalho de cada cartão |
| `openspec/changes/archive/` (13 changes, 60 arquivos) | 115605 | quase nunca (ver relatório) | fora: histórico |
| `.claude/quadro.md` | 10201 | a coordenadora; o gancho global o mostra no início da sessão | fora: é da coordenadora |
| `README.md` | 23758 | a pessoa; o agente, ao documentar chave | fora: doc da pessoa; a tabela de chaves passou a ser conferida por teste |
| `.claude/settings.local.json` | 70 | o app | fora: config, não texto |

Total de texto de instrução no repositório (CLAUDE.md + skills + comandos): **42722 bytes**, dos quais só os 1153 do `CLAUDE.md` entram sempre no contexto; das skills entram as descrições.

## `CLAUDE.md`, frase por frase

| # | Afirmação | Classe | Destino |
|---|---|---|---|
| 1 | Babá eletrônica do Rocky; ffmpeg no Windows; trechos, movimento e som; página vista de fora pelo Tailscale, nada público | julgamento | fica, numa frase |
| 2 | Stack: Node >= 20, ESM, sem build | repete | `package.json` (`engines`, `"type": "module"`, sem script de build) |
| 3 | UI estática em `web/`, JS puro | repete | a árvore de `web/` |
| 4 | Textos em pt-BR | julgamento | fica |
| 5 | Testes com `node --test`; ffmpeg via processo filho | repete | `package.json` (`npm test`), `src/captura.js` |
| 6 | Dispositivos desta máquina: `FHD Camera`, `Microfone (fifine  Microphone)` | repete | `config.local.example.json` |
| 7 | Nunca fixe dispositivo no código | checável | `test/regras-repo.test.js` ("nomes dos dispositivos...") |
| 8 | Servidor só em `127.0.0.1` | checável | `test/regras-repo.test.js` ("servidor HTTP só escuta em 127.0.0.1") |
| 9 | Acesso externo só pelo Tailscale Serve, nunca Funnel nem porta aberta | checável em parte + julgamento | `test/tailscale.test.js` já recusa Funnel; a frase fica curta |
| 10 | Nada de segredo ou gravação no git (`config.local.json`, `.env`, `gravacoes/` no `.gitignore`) | checável | `test/regras-repo.test.js` ("segredos, gravações e config local...") |
| 11 | Repositório é público | julgamento | fica |
| 12 | Especificação em `openspec/` (uma change por cartão); quadro em `.claude/quadro.md` | julgamento | fica |
| 13 | Parâmetros vêm de `config.json` sobreposto por `config.local.json` | repete em parte | `src/config.js`; fica a regra de onde pôr parâmetro novo |
| 14 | Cada chave documentada | checável | `test/regras-repo.test.js` ("toda chave... documentada no README") |
| 15 | (implícita na 13) chave nova validada ao carregar | checável | `test/regras-repo.test.js` ("toda chave... é validada ao carregar") |
| 16 | Nada fixo no código | julgamento | fica (não dá para achar toda constante por lint) |

Resultado da poda proposta: `CLAUDE.md` de 1153 para 587 bytes (`docs/auditoria-texto/experimento/CLAUDE.min.md`), a confirmar pelo experimento (par B × C).
