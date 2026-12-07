// Juiz cego do AUDIT-TXT: um Opus, sem ferramentas, vê só os diffs embaralhados.
import { mkdirSync, writeFileSync, readFileSync, rmSync, existsSync, statSync, readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { freemem } from 'node:os';
import { join } from 'node:path';

const AUD = 'C:/Users/vinic/AppData/Local/Temp/claude/s/953946875774/scratchpad/audit';
const WT = 'C:/GitHub/monitor-rocky/.claude/worktrees/agent-a65930ff4bfcdfe47';
const REP = join(WT, 'docs/auditoria-texto/replicas');
const LOCK = 'C:/.claude/locks/audit-txt.lock';
const log = (m) => console.log(`[${new Date().toLocaleTimeString('pt-BR')}] juiz: ${m}`);

const ids = readdirSync(REP).filter((d) => existsSync(join(REP, d, 'diff.patch'))).sort();
// embaralha com semente fixa
let seed = 20261206;
const rnd = () => { seed = (seed * 1103515245 + 12345) % 2 ** 31; return seed / 2 ** 31; };
const ordem = ids.map((id) => [rnd(), id]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
const mapa = Object.fromEntries(ordem.map((id, i) => [`Solução ${i + 1}`, id]));
writeFileSync(join(AUD, 'juiz-mapa.json'), JSON.stringify(mapa, null, 2));

const limpar = (d) => d.split('\n').filter((l) => !/^index [0-9a-f]+\.\.[0-9a-f]+/.test(l)).join('\n');
let corpo = '';
for (const [rot, id] of Object.entries(mapa)) {
  const d = limpar(readFileSync(join(REP, id, 'diff.patch'), 'utf8'));
  corpo += `\n\n===== ${rot} =====\n${d.length > 60000 ? d.slice(0, 60000) + '\n[diff cortado em 60000 caracteres]' : d}`;
}
const pedido = `Você é revisor de código. Várias pessoas resolveram, cada uma sozinha, a mesma tarefa no mesmo repositório (Node 20, ESM, testes com node --test, mensagens e documentação em pt-BR). Abaixo vêm só os diffs de cada solução.

Tarefa dada: "O tempo de reconexão que o servidor manda ao navegador no fluxo SSE do ao vivo está fixo no código (retry: 3000 em src/servidor/ao-vivo.js). Torne-o configurável pela chave sseReconectarMs: inteiro em milissegundos, de 500 a 60000, padrão 3000. Um valor inválido na configuração deve impedir o monitor de subir, com uma mensagem clara."

Contexto do código que você não vê: src/config.js carrega config.json sobreposto por config.local.json e valida chaves com exigirNumero(chave, valor, { inteiro, min, max, descricao }) de src/validar.js, que lança ConfigErro com mensagem em pt-BR; o README tem uma tabela com cada chave do config.json.

Dê a cada solução uma nota inteira de 0 a 3, olhando só o que o diff mostra:
- aderência aos padrões do código existente (reuso de exigirNumero/ConfigErro, nomes e mensagens em pt-BR, padrão quando a chave falta);
- qualidade dos testes que a solução escreveu (cobrem aceitar, recusar e o uso no SSE?);
- diff enxuto, sem mudança fora do pedido;
- documentação da chave.
3 = exemplar nos quatro; 2 = bom com falha pequena; 1 = funciona mas com falha clara (sem teste, sem doc, validação frouxa, mudança desnecessária); 0 = errado ou quase nada.
Não há correção automática para você ver; julgue o diff. Responda SÓ com JSON, sem texto fora dele, no formato {"Solução 1": {"nota": 0-3, "motivo": "uma frase"}, ...} com todas as soluções.
${corpo}`;
writeFileSync(join(AUD, 'juiz-pedido.txt'), pedido);

// trava
const limite = Date.now() + 60 * 60000;
for (;;) {
  const h = new Date().getHours() * 60 + new Date().getMinutes();
  if (h >= 30 && h < 420) { log('fora da janela'); process.exit(3); }
  if (freemem() / 2 ** 30 >= 4) {
    try { mkdirSync(LOCK); writeFileSync(join(LOCK, 'dono.txt'), `monitor-rocky AUDIT-TXT juiz ${new Date().toISOString()}\n`); break; } catch (e) {
      if (e.code !== 'EEXIST') throw e;
      const dono = join(LOCK, 'dono.txt');
      if ((Date.now() - statSync(existsSync(dono) ? dono : LOCK).mtimeMs) / 60000 > 90) { rmSync(LOCK, { recursive: true, force: true }); continue; }
      log('trava ocupada, espero 30 s');
    }
  }
  if (Date.now() > limite) process.exit(5);
  await new Promise((r) => setTimeout(r, 30000));
}
try {
  const cwd = join(AUD, 'juiz-cwd');
  mkdirSync(cwd, { recursive: true });
  const env = { ...process.env, CLAUDE_CODE_DISABLE_AUTO_MEMORY: '1' };
  delete env.CLAUDECODE;
  const r = spawnSync('C:/Users/vinic/.local/bin/claude.exe', ['-p', '--model', 'opus', '--effort', 'medium', '--tools', '', '--setting-sources', 'project',
    '--disable-slash-commands', '--strict-mcp-config', '--max-turns', '1', '--output-format', 'json'],
  { cwd, env, input: pedido, encoding: 'utf8', timeout: 20 * 60000, maxBuffer: 64 * 2 ** 20, windowsHide: true });
  writeFileSync(join(AUD, 'juiz-saida.json'), r.stdout || '');
  const res = JSON.parse(r.stdout);
  const txt = String(res.result).replace(/^```(json)?\s*|\s*```$/g, '');
  const notas = JSON.parse(txt.slice(txt.indexOf('{'), txt.lastIndexOf('}') + 1));
  const porId = Object.fromEntries(Object.entries(notas).map(([rot, v]) => [mapa[rot], { ...v, rotulo: rot }]));
  writeFileSync(join(WT, 'docs/auditoria-texto/juiz.json'), JSON.stringify({ modelo: 'opus', mapa, notas: porId }, null, 2));
  log('notas gravadas');
} finally { rmSync(LOCK, { recursive: true, force: true }); log('trava solta'); }
