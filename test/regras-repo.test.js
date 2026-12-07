// Regras do repositório que antes viviam só como texto no CLAUDE.md (AUDIT-TXT).
// Cada teste aqui substitui uma frase das instruções para agentes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import http from 'node:http';
import { cenario } from './servidor-util.js';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const ler = (rel) => readFileSync(join(RAIZ, rel), 'utf8');
const CONFIG = JSON.parse(ler('config.json'));

function arquivosJs(dir) {
  const saida = [];
  for (const nome of readdirSync(join(RAIZ, dir))) {
    const rel = `${dir}/${nome}`;
    if (statSync(join(RAIZ, rel)).isDirectory()) {
      if (nome === 'vendor' || nome === 'node_modules') continue;
      saida.push(...arquivosJs(rel));
    } else if (/\.(js|html|css|vbs|ps1)$/.test(nome)) saida.push(rel);
  }
  return saida;
}

// Chaves de texto livre (comando, nome de dispositivo, preset do ffmpeg etc.): o próprio
// programa externo valida. Chave nova fora desta lista precisa de validação no código.
const SEM_VALIDACAO = new Set([
  'video', 'audio', 'ffmpeg', 'ffprobe', 'resolucao', 'preset', 'clipePreset', 'audioBitrate',
  'ouvirComando', 'ouvirArgs', 'alertaToast', 'deteccao', 'movimentoCanal',
]);

test('toda chave do config.json está documentada no README', () => {
  const readme = ler('README.md');
  const faltam = Object.keys(CONFIG).filter((k) => !readme.includes(`\`${k}\``));
  assert.deepEqual(faltam, [], `Documente no README (entre crases): ${faltam.join(', ')}`);
});

test('toda chave do config.json é validada ao carregar (ou está na lista de texto livre)', () => {
  const codigo = ler('src/config.js') + ler('src/deteccao/config.js');
  const citada = (k) => codigo.includes(`'${k}'`) || codigo.includes(`"${k}"`) || codigo.includes(`cfg.${k}`);
  const faltam = Object.keys(CONFIG).filter((k) => !SEM_VALIDACAO.has(k) && !citada(k));
  assert.deepEqual(faltam, [], `Valide em src/config.js ou src/deteccao/config.js: ${faltam.join(', ')}`);
});

test('nomes dos dispositivos desta máquina não ficam fixos no código', () => {
  const proibidos = [/FHD Camera/i, /fifine/i];
  const achados = [];
  for (const dir of ['src', 'scripts', 'web']) {
    for (const f of arquivosJs(dir)) {
      const t = ler(f);
      for (const p of proibidos) if (p.test(t)) achados.push(`${f}: ${p}`);
    }
  }
  assert.deepEqual(achados, [], 'Dispositivo vem da configuração (config.local.json), nunca do código.');
});

test('segredos, gravações e config local ficam fora do git', () => {
  const ignorados = ler('.gitignore').split(/\r?\n/).map((l) => l.trim());
  for (const item of ['config.local.json', '.env', 'gravacoes/', 'logs/', '*.pem']) {
    assert.ok(ignorados.includes(item), `.gitignore precisa ter ${item}`);
  }
  const rastreados = execFileSync('git', ['ls-files'], { cwd: RAIZ, encoding: 'utf8' }).split(/\r?\n/);
  const ruins = rastreados.filter((f) => /(^|\/)config\.local\.json$|(^|\/)\.env(\.|$)|^gravacoes\/|\.pem$|\.mp4$/.test(f));
  assert.deepEqual(ruins, []);
});

test('servidor HTTP só escuta em 127.0.0.1; os outros servidores são pipes locais', async () => {
  // Quem cria servidor em src/: só a página (HTTP) e os pipes nomeados do controle e da detecção.
  const criam = arquivosJs('src').filter((f) => /createServer\(/.test(ler(f))).sort();
  assert.deepEqual(criam, ['src/canal.js', 'src/deteccao/pipe.js', 'src/servidor/app.js']);
  for (const f of arquivosJs('src')) assert.ok(!/['"](0\.0\.0\.0|::)['"]/.test(ler(f)), `${f} cita 0.0.0.0 ou ::`);
  const original = http.Server.prototype.listen;
  const hosts = [];
  http.Server.prototype.listen = function (...args) { hosts.push(args[1]); return original.apply(this, args); };
  try {
    const c = await cenario();
    await c.fim();
  } finally { http.Server.prototype.listen = original; }
  assert.deepEqual(hosts, ['127.0.0.1']);
});
