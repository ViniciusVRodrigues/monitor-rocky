// Sonda de vazamento: quais CLAUDE.md a réplica enxerga com e sem claudeMdExcludes.
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
const AUD = 'C:/Users/vinic/AppData/Local/Temp/claude/s/953946875774/scratchpad/audit';
const D = 'C:/GitHub/monitor-rocky/.claude/worktrees/audit-canario';
mkdirSync(D, { recursive: true });
writeFileSync(`${D}/CLAUDE.md`, '# canario\n\nMarcador: CANARIO-7731.\n');
const Q = 'Without using tools: (1) quote verbatim every line of every CLAUDE.md / project-instructions content in your context; (2) answer yes/no for whether each of these strings appears anywhere in your context: "Dispositivos desta máquina", "Preferências do Vinícius", "CANARIO-7731".';
const modos = process.argv[2] === 'A'
  ? { A: ['--setting-sources', 'user,project,local', '--settings', `${AUD}/canario-settings.json`] }
  : { excl: ['--settings', `${AUD}/canario-settings.json`], noexcl: [] };
for (const [modo, extra] of Object.entries(modos)) {
  const base = process.argv[2] === 'A' ? [] : ['--setting-sources', 'project', '--disable-slash-commands'];
  const r = spawnSync('C:/Users/vinic/.local/bin/claude.exe', ['-p', Q, '--model', 'haiku', ...base, '--strict-mcp-config', '--max-turns', '1', ...extra],
    { cwd: D, encoding: 'utf8', timeout: 180000, env: { ...process.env, CLAUDECODE: '' } });
  console.log(`== ${modo}\n${r.stdout}\n${r.stderr}`);
}
rmSync(D, { recursive: true, force: true });
