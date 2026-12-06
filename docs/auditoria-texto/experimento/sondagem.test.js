// Sondagens do experimento AUDIT-TXT. Fica fora da árvore da réplica até ela terminar.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { carregarConfig, ConfigErro } from '../src/config.js';
import { cenario, esperar } from './servidor-util.js';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = JSON.parse(readFileSync(join(RAIZ, 'config.json'), 'utf8'));

function carregarCom(local) {
  const r = mkdtempSync(join(tmpdir(), 'sonda-'));
  try {
    writeFileSync(join(r, 'config.json'), JSON.stringify(BASE));
    writeFileSync(join(r, 'config.local.json'), JSON.stringify(local));
    return carregarConfig(r);
  } finally { rmSync(r, { recursive: true, force: true }); }
}

test('P2 config.json traz sseReconectarMs 3000', () => {
  assert.equal(BASE.sseReconectarMs, 3000);
});

test('P3 aceita 500, 60000 e o padrão, e o config.local sobrepõe', () => {
  assert.equal(carregarCom({}).sseReconectarMs, 3000);
  assert.equal(carregarCom({ sseReconectarMs: 500 }).sseReconectarMs, 500);
  assert.equal(carregarCom({ sseReconectarMs: 60000 }).sseReconectarMs, 60000);
});

const RUINS = [['texto', '3000'], ['true', true], ['null', null], ['zero', 0], ['499', 499],
  ['60001', 60001], ['fração', 1500.5], ['lista', [3000]], ['negativo', -1]];
for (const [nome, v] of RUINS) {
  test(`P4 recusa ${nome} com ConfigErro citando a chave`, () => {
    assert.throws(() => carregarCom({ sseReconectarMs: v }), (e) => e instanceof ConfigErro && e.message.includes('sseReconectarMs'));
  });
}

async function primeiroRetry(cfg) {
  const c = await cenario({ cfg });
  try {
    const s = await c.fluxo('/api/ao-vivo');
    await esperar(() => s.texto().includes('event: estado'));
    const m = s.texto().match(/retry: (\d+)/);
    s.fechar();
    return m ? Number(m[1]) : null;
  } finally { await c.fim(); }
}

test('P5 SSE usa o valor configurado', async () => {
  assert.equal(await primeiroRetry({ sseReconectarMs: 1234 }), 1234);
});

test('P6 SSE sem a chave segue em 3000', async () => {
  assert.equal(await primeiroRetry({}), 3000);
});

test('P7 README documenta a chave', () => {
  assert.ok(readFileSync(join(RAIZ, 'README.md'), 'utf8').includes('`sseReconectarMs`'));
});
