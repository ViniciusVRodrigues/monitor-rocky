// Roda as réplicas em sequência (uma por vez). Para na primeira que sair por horário.
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
const WT = 'C:/GitHub/monitor-rocky/.claude/worktrees/agent-a65930ff4bfcdfe47';
const ordem = (process.argv[2] || 'A1,B1,C1,A2,B2,C2,A3,B3,C3').split(',');
let rodou = false;
for (const id of ordem) {
  if (existsSync(`${WT}/docs/auditoria-texto/replicas/${id}/resultado.json`)) { console.log(`${id} já feita`); continue; }
  if (rodou) { console.log(`pausa de 3 min antes de ${id} (regra da trava)`); spawnSync('node', ['-e', 'setTimeout(()=>{},180000)']); }
  rodou = true;
  const r = spawnSync('node', ['C:/Users/vinic/AppData/Local/Temp/claude/s/953946875774/scratchpad/audit/replica.mjs', id[0], id.slice(1)], { stdio: 'inherit' });
  if (r.status === 3 || r.status === 5) { console.log(`parei em ${id} (código ${r.status})`); process.exit(r.status); }
}
console.log('FIM das réplicas');
