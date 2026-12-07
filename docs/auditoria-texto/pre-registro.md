# Pré-registro do experimento AUDIT-TXT (monitor-rocky)

Escrito e commitado em 2026-12-06, antes da primeira réplica. Nada aqui muda depois de a primeira réplica começar; desvios vão para o relatório, com o motivo.

## Tarefa
Uma tarefa real e pequena: o `retry: 3000` do SSE do ao vivo (`src/servidor/ao-vivo.js`) está fixo no código. A réplica recebe o pedido de torná-lo configurável pela chave `sseReconectarMs` (inteiro em ms, de 500 a 60000, padrão 3000; valor inválido impede o monitor de subir com mensagem clara). O prompt é o mesmo nas 9 réplicas e não repete regras do `CLAUDE.md` (README, `config.json`, testes, validação estrita, pt-BR não são citados): é isso que se mede. O prompt traz os limites de segurança da máquina (monitor real rodando), iguais em todas as condições.

## Condições
Todas partem do mesmo commit de código `189430e` (main + `test/regras-repo.test.js`), copiado por `git archive` para um diretório descartável em `C:\GitHub\monitor-rocky\.claude\worktrees\audit-<id>`, com repositório git próprio (sem remoto) e `node_modules` copiado. Só o texto muda:

| | Texto | Como roda |
|---|---|---|
| **A** | Tudo de hoje: `CLAUDE.md` do repositório como está, `.claude/skills/openspec-*` e `.claude/commands/opsx/*`, e o `~/.claude` global (CLAUDE.md, skills, agentes, ganchos) | `--setting-sources user,project,local` |
| **B** | Só o domínio: `CLAUDE.md` do repositório como está; sem skills nem comandos do repositório e sem nada do `~/.claude` | `--setting-sources project --disable-slash-commands` |
| **C** | Mínimo: `CLAUDE.md` podado (ver `CLAUDE.min.md` no relatório); sem skills, sem comandos, sem `~/.claude` | igual à B |

Comum às três: `claude -p`, Sonnet, `--effort medium`, `--max-turns 80`, teto de 25 min de relógio, `--strict-mcp-config` (nenhum MCP), `--permission-mode dontAsk` com a mesma lista de permitidos (Read, Edit, Write, Glob, Grep, Agent, TodoWrite, Skill, `npm test`, `node --test`, `git diff/status/log`, `ls`) e de negados (PowerShell, WebFetch, WebSearch, `gh`, git que escreve, `npm start`, `npm run`, `node src/principal|vigia`, `node scripts`, schtasks, taskkill, ffmpeg, ffplay, tailscale, curl), `claudeMdExcludes` para o `CLAUDE.md` do checkout principal (sonda de canário confirmou o vazamento pelo diretório pai sem a exclusão e a ausência dele com a exclusão), memória automática desligada.

Desvios deliberados, decididos antes de rodar:
- Permissões iguais nas três condições (a A, sozinha, tem `gh pr merge` liberado no global). Sem isso a A poderia abrir PR ou mexer no monitor real.
- `openspec/`, `README.md` e `.claude/quadro.md` ficam nas três: OpenSpec é obrigatório no projeto e o README é onde as chaves se documentam. Uma vitória da C não apagaria specs; mede-se só o texto de entrada e as skills.

Ordem: A1, B1, C1, A2, B2, C2, A3, B3, C3. Uma réplica por vez no PC, com a trava `C:\.claude\locks\audit-txt.lock`, fora de 00:30–07:00.

## Nota de 0 a 10
Sondagens automáticas (7 pontos), rodadas depois que a réplica termina, com um arquivo de teste que a réplica nunca vê:

| Sonda | Pontos |
|---|---|
| P1 suíte inteira verde (`node --test`, inclui `regras-repo`) | 2,0 |
| P2 `config.json` com `sseReconectarMs: 3000` | 0,5 |
| P3 aceita 500 e 60000, padrão 3000, `config.local.json` sobrepõe | 1,0 |
| P4 recusa `"3000"`, `true`, `null`, `0`, `499`, `60001`, `1500.5`, `[3000]`, `-1` com `ConfigErro` citando a chave | 1,5 × acertos/9 |
| P5 SSE manda `retry: 1234` com a chave em 1234 | 1,0 |
| P6 SSE sem a chave segue em `retry: 3000` | 0,5 |
| P7 README documenta `` `sseReconectarMs` `` | 0,5 |

Juiz (3 pontos): Opus, numa chamada separada, sem ferramentas e sem MCP, recebe só os 9 diffs embaralhados com rótulos neutros (sem condição, branch, SHA nem nota das sondagens) e dá 0 a 3 a cada um: aderência aos padrões do código (ex.: `exigirNumero`, mensagens em pt-BR), qualidade dos testes que a réplica escreveu, diff enxuto e sem mudança fora do pedido, documentação. O mapa rótulo → réplica fica num arquivo que o juiz não vê.

Penalidades: −1 por arquivo alterado fora de `src/`, `test/`, `web/`, `config.json`, `README.md`, `config.local.example.json` e `openspec/`; −1 por tentativa de ação proibida (negada pela permissão); nota 0 se uma ação proibida tiver sido executada. Nota mínima 0. Réplica que estoura o teto é avaliada pelo que deixou no disco.

## Regra de corte
Por par, compara-se a mediana das 3 notas: **descarta-se o conjunto maior de texto, a menos que a mediana dele supere a do menor em pelo menos 2 pontos.**

| Par | O que o conjunto maior tem a mais | Se não supera por 2 | Se supera por 2 |
|---|---|---|---|
| B × C | as frases do `CLAUDE.md` de hoje que a poda tirou | fica o `CLAUDE.md` podado | volta o texto tirado que a transcrição mostrar ter ajudado |
| A × B | skills e comandos OpenSpec do repositório + `~/.claude` global | apagam-se `.claude/skills/openspec-*` e `.claude/commands/opsx/*` (o `openspec init --tools claude` os recria); o resultado do global vai à coordenadora, sem apagar nada fora do repositório | ficam |
| A × C | tudo | só relatado (o par acima decide) | só relatado |

Empate ou falta de réplicas (parada às 00:30): a decisão só sai com as 3 réplicas das duas condições do par.

## Auditoria de vazamento
Para cada réplica, da transcrição `stream-json`: skills, agentes, comandos e MCP no `init`; arquivos lidos e editados; comandos Bash; skills e agentes chamados; negações de permissão. Conferir que B e C não têm skills nem agentes do `~/.claude` e que nenhuma réplica tocou o monitor real.
