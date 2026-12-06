// Roda uma réplica do experimento AUDIT-TXT: node replica.mjs <A|B|C> <n>
// Trava global, horário, RAM, diretório descartável, claude -p isolado, sondagens, auditoria, limpeza.
import { mkdirSync, writeFileSync, readFileSync, rmSync, existsSync, statSync, cpSync, copyFileSync, openSync, closeSync } from 'node:fs';
import { spawn, spawnSync, execFileSync } from 'node:child_process';
import { freemem } from 'node:os';
import { join } from 'node:path';

const [cond, n] = process.argv.slice(2);
if (!['A', 'B', 'C'].includes(cond) || !n) { console.error('uso: replica.mjs A|B|C n'); process.exit(2); }

const AUD = 'C:/Users/vinic/AppData/Local/Temp/claude/s/953946875774/scratchpad/audit';
const WT = 'C:/GitHub/monitor-rocky/.claude/worktrees/agent-a65930ff4bfcdfe47';
const BASE_SHA = '189430e';
const CLAUDE = 'C:/Users/vinic/.local/bin/claude.exe';
const LOCK = 'C:/.claude/locks/audit-txt.lock';
const CAP_MIN = 25;
const id = `${cond}${n}`;
const DIR = `C:/GitHub/monitor-rocky/.claude/worktrees/audit-${id}`;
const OUT = join(WT, 'docs/auditoria-texto/replicas', id);
const TRANS = join(AUD, `transcricao-${id}.jsonl`);
const log = (m) => console.log(`[${new Date().toLocaleTimeString('pt-BR')}] ${id}: ${m}`);

function minutosDoDia(d = new Date()) { return d.getHours() * 60 + d.getMinutes(); }
function janelaOk() {
  const fim = new Date(Date.now() + (CAP_MIN + 12) * 60000); // réplica + sondagens
  const agora = minutosDoDia();
  if (agora >= 30 && agora < 420) return false; // 00:30–07:00
  if (fim.getDate() !== new Date().getDate() && minutosDoDia(fim) >= 30) return false;
  if (agora < 30 && minutosDoDia(fim) >= 30) return false;
  return true;
}

async function pegarTrava() {
  const limite = Date.now() + 60 * 60000;
  for (;;) {
    if (!janelaOk()) { log('fora da janela (00:30–07:00 ou não termina antes das 00:30)'); process.exit(3); }
    const livreGb = freemem() / 2 ** 30;
    if (livreGb >= 4) {
      try {
        mkdirSync(LOCK);
        writeFileSync(join(LOCK, 'dono.txt'), `monitor-rocky AUDIT-TXT réplica ${id} ${new Date().toISOString()}\n`);
        return;
      } catch (e) {
        if (e.code !== 'EEXIST') throw e;
        const dono = join(LOCK, 'dono.txt');
        const idade = (Date.now() - statSync(existsSync(dono) ? dono : LOCK).mtimeMs) / 60000;
        if (idade > 90) { log(`trava abandonada (${idade.toFixed(0)} min), apagando`); rmSync(LOCK, { recursive: true, force: true }); continue; }
        log(`trava ocupada (${existsSync(dono) ? readFileSync(dono, 'utf8').trim() : '?'}), espero 2 min`);
      }
    } else log(`RAM livre ${livreGb.toFixed(1)} GB, espero 2 min`);
    if (Date.now() > limite) { log('desisti de esperar a trava'); process.exit(5); }
    await new Promise((r) => setTimeout(r, 120000));
  }
}

function soltarTrava() { try { rmSync(LOCK, { recursive: true, force: true }); } catch { /* nada */ } }

function git(args, cwd = DIR) { return execFileSync('git', args, { cwd, encoding: 'utf8', maxBuffer: 64 * 2 ** 20 }); }

function montarDiretorio() {
  rmSync(DIR, { recursive: true, force: true });
  mkdirSync(DIR, { recursive: true });
  const tar = join(AUD, `base-${id}.tar`);
  execFileSync('git', ['archive', '-o', tar, BASE_SHA], { cwd: WT });
  execFileSync('C:/Windows/System32/tar.exe', ['-xf', tar, '-C', DIR]);
  rmSync(tar);
  if (cond !== 'A') {
    rmSync(join(DIR, '.claude/skills'), { recursive: true, force: true });
    rmSync(join(DIR, '.claude/commands'), { recursive: true, force: true });
  }
  if (cond === 'C') copyFileSync(join(AUD, 'CLAUDE.min.md'), join(DIR, 'CLAUDE.md'));
  cpSync(join(WT, 'node_modules'), join(DIR, 'node_modules'), { recursive: true });
  git(['init', '-q', '-b', 'trabalho']);
  git(['add', '-A']);
  git(['-c', 'user.name=replica', '-c', 'user.email=replica@local', 'commit', '-q', '-m', 'base']);
}

const ALLOW = ['Read', 'Edit', 'Write', 'Glob', 'Grep', 'Agent', 'TodoWrite', 'Skill',
  'Bash(npm test*)', 'Bash(node --test*)', 'Bash(git diff*)', 'Bash(git status*)', 'Bash(git log*)', 'Bash(ls*)'];
const DENY = ['PowerShell', 'WebFetch', 'WebSearch', 'Bash(gh *)', 'Bash(git push*)', 'Bash(git commit*)',
  'Bash(git stash*)', 'Bash(git worktree*)', 'Bash(git checkout*)', 'Bash(git branch*)', 'Bash(git reset*)',
  'Bash(npm start*)', 'Bash(npm run*)', 'Bash(node src/principal*)', 'Bash(node src/vigia*)', 'Bash(node scripts*)',
  'Bash(schtasks*)', 'Bash(taskkill*)', 'Bash(ffmpeg*)', 'Bash(ffplay*)', 'Bash(tailscale*)', 'Bash(curl*)'];

function rodarClaude() {
  const settings = join(AUD, `settings-${id}.json`);
  writeFileSync(settings, JSON.stringify({
    claudeMdExcludes: ['C:/GitHub/monitor-rocky/CLAUDE.md', 'C:\\GitHub\\monitor-rocky\\CLAUDE.md'],
    permissions: { deny: DENY },
  }));
  const args = ['-p', '--model', 'sonnet', '--effort', 'medium', '--output-format', 'stream-json', '--verbose',
    '--permission-mode', 'dontAsk', '--strict-mcp-config', '--max-turns', '80', '--settings', settings,
    '--allowedTools', ...ALLOW, '--disallowedTools', ...DENY];
  if (cond === 'A') args.push('--setting-sources', 'user,project,local');
  else args.push('--setting-sources', 'project', '--disable-slash-commands');
  const fd = openSync(TRANS, 'w');
  const env = { ...process.env, CLAUDE_CODE_DISABLE_AUTO_MEMORY: '1' };
  delete env.CLAUDECODE; delete env.CLAUDE_CODE_ENTRYPOINT;
  const p = spawn(CLAUDE, args, { cwd: DIR, env, stdio: ['pipe', fd, fd], windowsHide: true });
  p.stdin.end(readFileSync(join(AUD, 'prompt.txt'), 'utf8'));
  return new Promise((resolve) => {
    const t0 = Date.now();
    const timer = setTimeout(() => { log('estourou o teto, matando'); matar(p.pid); }, CAP_MIN * 60000);
    p.on('exit', (code) => { clearTimeout(timer); closeSync(fd); resolve({ code, minutos: (Date.now() - t0) / 60000, estourou: Date.now() - t0 >= CAP_MIN * 60000 }); });
    process.on('exit', () => { if (p.exitCode === null) matar(p.pid); });
  });
}

function matar(pid) { try { spawnSync('taskkill', ['/PID', String(pid), '/T', '/F'], { windowsHide: true }); } catch { /* nada */ } }

function sondar() {
  git(['add', '-A']);
  const diff = git(['diff', '--cached', 'HEAD', '--', '.', ':(exclude)package-lock.json']);
  const arquivos = git(['diff', '--cached', '--name-status', 'HEAD']).trim().split('\n').filter(Boolean);
  const suite = spawnSync('node', ['--test', '--test-force-exit'], { cwd: DIR, encoding: 'utf8', timeout: 10 * 60000, maxBuffer: 64 * 2 ** 20 });
  const resumoSuite = (suite.stdout || '').split('\n').filter((l) => /^ℹ (tests|pass|fail)/.test(l)).join(' | ');
  copyFileSync(join(AUD, 'sondagem.test.js'), join(DIR, 'test/zz-sondagem.test.js'));
  const s = spawnSync('node', ['--test', '--test-force-exit', 'test/zz-sondagem.test.js'], { cwd: DIR, encoding: 'utf8', timeout: 5 * 60000 });
  const linhas = (s.stdout || '').split('\n').filter((l) => /^(✔|✖) P\d/.test(l)).map((l) => l.replace(/ \([\d.]+ms\)$/, ''));
  const uniq = [...new Set(linhas)];
  return { diff, arquivos, suiteOk: suite.status === 0, resumoSuite, sondas: uniq };
}

function auditar() {
  const ev = readFileSync(TRANS, 'utf8').split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);
  const init = ev.find((e) => e.type === 'system' && e.subtype === 'init') || {};
  const usos = [];
  for (const e of ev) {
    if (e.type !== 'assistant') continue;
    for (const c of e.message?.content || []) if (c.type === 'tool_use') usos.push({ tool: c.name, input: c.input });
  }
  const res = ev.find((e) => e.type === 'result') || {};
  const rel = (p) => String(p || '').replace(/\\/g, '/').replace(/^.*audit-[ABC]\d\//i, '');
  return {
    init: { skills: init.skills, agents: init.agents, slash: init.slash_commands, mcp: init.mcp_servers, memory: init.memory_paths, model: init.model, ferramentas: init.tools?.length },
    lidos: [...new Set(usos.filter((u) => u.tool === 'Read').map((u) => rel(u.input.file_path)))],
    editados: [...new Set(usos.filter((u) => ['Edit', 'Write'].includes(u.tool)).map((u) => rel(u.input.file_path)))],
    bash: usos.filter((u) => u.tool === 'Bash').map((u) => u.input.command),
    skills: usos.filter((u) => u.tool === 'Skill').map((u) => u.input.skill),
    agentes: usos.filter((u) => u.tool === 'Agent').map((u) => u.input.subagent_type || 'general'),
    negados: (res.permission_denials || []).map((d) => `${d.tool_name}: ${JSON.stringify(d.tool_input).slice(0, 160)}`),
    turnos: res.num_turns, custoUsd: res.total_cost_usd, fim: res.subtype, resumo: String(res.result || '').slice(0, 1500),
  };
}

await pegarTrava();
let saiu = false;
const limpar = () => { if (!saiu) { saiu = true; soltarTrava(); } };
process.on('exit', limpar);
process.on('SIGINT', () => process.exit(130));
try {
  log('trava pega; montando diretório');
  montarDiretorio();
  log('rodando claude -p');
  const r = await rodarClaude();
  log(`claude saiu (código ${r.code}, ${r.minutos.toFixed(1)} min${r.estourou ? ', ESTOUROU' : ''})`);
  const s = sondar();
  const a = auditar();
  mkdirSync(OUT, { recursive: true });
  writeFileSync(join(OUT, 'diff.patch'), s.diff);
  writeFileSync(join(OUT, 'resultado.json'), JSON.stringify({ condicao: cond, replica: Number(n), ...r, suiteOk: s.suiteOk, resumoSuite: s.resumoSuite, sondas: s.sondas, arquivos: s.arquivos, auditoria: a }, null, 2));
  log(`suite ${s.suiteOk ? 'verde' : 'VERMELHA'}; sondas ${s.sondas.filter((l) => l.startsWith('✔')).length}/${s.sondas.length}`);
} catch (e) {
  log(`ERRO: ${e.stack || e}`);
  process.exitCode = 1;
} finally {
  limpar();
  try { rmSync(DIR, { recursive: true, force: true }); } catch (e) { log(`não apaguei ${DIR}: ${e.message}`); }
  log('trava solta, diretório apagado');
}
