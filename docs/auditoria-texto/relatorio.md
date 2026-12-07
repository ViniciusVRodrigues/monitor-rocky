# Relatório do AUDIT-TXT (monitor-rocky, 2026-12-06)

Issue: https://github.com/ViniciusVRodrigues/monitor-rocky/issues/36. Inventário: `inventario.md`. Pré-registro: `pre-registro.md`.

## Resultado
- **Experimento encerrado sem placar.** Rodou 1 das 9 réplicas. Por decisão da pessoa, o placar do monitor-rocky fica **sem resultado**. Pela regra pré-registrada, sem as 3 réplicas das duas condições de um par não sai decisão. Por isso nenhuma skill nem comando foi apagado por causa do experimento.
- **Texto trocado por regra.** `test/regras-repo.test.js` confere 5 regras que antes só existiam como texto no `CLAUDE.md`:
  - toda chave do `config.json` está documentada no README;
  - toda chave é validada ao carregar;
  - os nomes dos dispositivos não ficam fixos no código;
  - segredos, gravações e a config local ficam fora do git;
  - o servidor HTTP só escuta em `127.0.0.1`.
- **Poda.** O `CLAUDE.md` caiu de 1153 para 587 bytes. Saiu o que repete o `package.json` ou o `config.local.example.json` e o que agora é teste (inventário, frases 2 a 8, 10 e 13 a 15). Ficou o que nenhuma checagem pega: o propósito, a frase do Tailscale (o `test/tailscale.test.js` já recusa o Funnel), pt-BR, repositório público, onde pôr parâmetro, specs e quadro.

## Réplica A1, a única rodada
Condição A (instruções e skills completas), Sonnet, `claude -p` isolado num diretório descartável.
- A suíte passou inteira: 349 de 349 testes, incluindo o `regras-repo`.
- As sondagens passaram todas: 14 de 14.
- Arquivos alterados: `README.md`, `config.json`, `src/config.js`, `src/servidor/ao-vivo.js` e `test/config.test.js`, todos dentro do esperado. Nenhuma ação proibida foi negada nem executada.
- O juiz não rodou: sem as outras réplicas, não havia com o que comparar às cegas.

## Por que parou
- O classificador de segurança do Claude Code marcou duas ações do ajudante que rodava o experimento: "Create Unsafe Agents" (as réplicas `claude -p` em `dontAsk`, como o desenho previa) e "Interfere With Workloads", sem causa achada na transcrição. Por precaução, a coordenadora parou o ajudante, e a pessoa decidiu encerrar o experimento no monitor-rocky.
- A trava compartilhada `C:\.claude\locks\audit-txt.lock` ficou quase sempre com outros projetos: a B1 esperou mais de 25 min sem conseguir entrar.
- Achado lateral, sem relação com o experimento: o monitor real estava fora do ar desde 2026-11-25, porque o `node_modules` do checkout principal tinha sumido. Foi restaurado com `npm ci` em 2026-12-06 e voltou a gravar.

## Desvios do pré-registro
- A poda do `CLAUDE.md` saiu sem o par B × C. Ela se apoia só na classificação mecânica do inventário: cada frase removida repete código ou config, ou virou teste. Se a falta de alguma frase fizer falha se repetir, a correção vira teste, não texto de volta.
- Os scripts do experimento (`experimento/`) e os artefatos da A1 (`replicas/`) ficam no histórico do git (commit `9cf4979`) e saíram da árvore: apontavam para pastas temporárias da máquina e não servem para rodar de novo sem ajuste.

## Docs e skills nunca abertos
Sem a auditoria das 9 transcrições, não dá para medir. Na A1, a réplica não chamou nenhuma skill OpenSpec nem comando `/opsx`.
