// O hook também tem teste: se alguém "afrouxar" o script, o CI avisa.
// As chaves falsas são montadas em tempo de execução para este arquivo não parecer um segredo.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const rodar = (entrada) => spawnSync(process.execPath, ['scripts/bloqueia-segredo.js'], { input: JSON.stringify(entrada), encoding: 'utf8' });
const SCRIPT = resolve('scripts/bloqueia-segredo.js');
const chaveFalsa = 'sk-' + 'ant-' + 'x'.repeat(40);

test('hook bloqueia conteúdo com chave', () => {
  const r = rodar({ tool_name: 'Write', tool_input: { file_path: 'src/config.js', content: `const k = "${chaveFalsa}";` } });
  assert.equal(r.status, 2);
  assert.match(r.stderr, /Bloqueado/);
});

test('hook bloqueia escrever no .env', () => {
  const r = rodar({ tool_name: 'Write', tool_input: { file_path: '/repo/.env', content: 'PORT=3000' } });
  assert.equal(r.status, 2);
});

test('hook deixa passar código normal e o .env.exemplo', () => {
  assert.equal(rodar({ tool_name: 'Edit', tool_input: { file_path: 'src/app.js', new_string: 'const porta = 3000;' } }).status, 0);
  assert.equal(rodar({ tool_name: 'Write', tool_input: { file_path: '.env.exemplo', content: 'ANTHROPIC_API_KEY=' } }).status, 0);
});

// Casos que faltavam. A chave continua montada em tempo de execução: nada parecido com segredo fica neste arquivo.
const ORIENTACAO = /Use variável de ambiente/;

test('hook bloqueia chave escondida num comentário de uma edição (Edit em src/reservas.js)', () => {
  const r = rodar({ tool_name: 'Edit', tool_input: { file_path: 'src/reservas.js', new_string: `// TODO: tirar depois ${chaveFalsa}` } });
  assert.equal(r.status, 2);
  assert.match(r.stderr, /chave da Anthropic no conteúdo/);
  assert.match(r.stderr, ORIENTACAO, 'a mensagem orienta a usar variável de ambiente');
});

test('hook bloqueia chave em qualquer uma das edições de um MultiEdit (src/salas.js)', () => {
  const r = rodar({
    tool_name: 'MultiEdit',
    tool_input: { file_path: 'src/salas.js', edits: [{ new_string: 'const a = 1;' }, { new_string: `const k = '${chaveFalsa}';` }] },
  });
  assert.equal(r.status, 2);
  assert.match(r.stderr, /chave da Anthropic no conteúdo/);
});

test('pre-commit (--git) recusa chave que está no stage, mesmo fora de src/config.js', () => {
  // Repositório git descartável no diretório temporário do sistema: a chave só existe lá, e só durante o teste.
  const pasta = mkdtempSync(join(tmpdir(), 'hook-segredo-'));
  try {
    const git = (...args) => spawnSync('git', args, { cwd: pasta, encoding: 'utf8' });
    git('init', '-q');
    mkdirSync(join(pasta, 'src'));
    writeFileSync(join(pasta, 'src', 'salas.js'), `// chave de teste: ${chaveFalsa}\nexport const SALAS = [];\n`);
    git('add', 'src/salas.js');
    const r = spawnSync(process.execPath, [SCRIPT, '--git'], { cwd: pasta, encoding: 'utf8' });
    assert.equal(r.status, 1);
    assert.match(r.stderr, /chave da Anthropic no que vai ser commitado/);
    assert.match(r.stderr, ORIENTACAO);
  } finally {
    rmSync(pasta, { recursive: true, force: true });
  }
});
