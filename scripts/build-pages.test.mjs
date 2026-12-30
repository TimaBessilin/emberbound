import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  renameSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const script = fileURLToPath(new URL('build-pages.mjs', import.meta.url))
const audio = ['fire', 'forge', 'hit', 'music', 'music-whisperwood', 'music-caverns', 'music-ruins', 'music-abyss', 'ui', 'win']

function temporary(t) {
  const dir = mkdtempSync(join(tmpdir(), 'emberbound-pages-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  return dir
}

function run(dir, ...args) {
  return spawnSync(process.execPath, [script, ...args], { cwd: dir, encoding: 'utf8' })
}

test('the static tree contains just the game entry, its dependencies and playback assets', (t) => {
  const dir = temporary(t)
  const result = run(dir, 'site')
  assert.equal(result.status, 0, result.stderr)
  const site = join(dir, 'site')
  assert.deepEqual(JSON.parse(readFileSync(join(site, 'audio.json'))), audio)
  assert.equal(readFileSync(join(site, '.nojekyll')).length, 0)
  const expected = new Set([
    'index.html',
    'credits.html',
    'assets/wordmark.svg',
    'assets/flame.svg',
    'audio.json',
    '.nojekyll',
    ...audio.map((n) => 'assets/audio/' + n + '.mp3'),
  ])
  const html = readFileSync(join(site, 'index.html'), 'utf8')
  for (const [, url] of html.matchAll(/(?:href|src)="([^"]+)"/g)) expected.add(url)
  // Follow the game's static ESM imports, including multiline named imports.
  for (const file of expected) {
    if (!file.endsWith('.js')) continue
    const text = readFileSync(join(site, file), 'utf8')
    for (const [, url] of text.matchAll(/\bfrom\s+['"](\.[^'"]+)['"]/g)) {
      expected.add(join(dirname(file), url))
    }
  }
  const entries = readdirSync(site, { recursive: true, withFileTypes: true })
  const actual = entries
    .filter((e) => !e.isDirectory())
    .map((e) => {
      assert.ok(e.isFile())
      return join(e.parentPath ?? e.path, e.name)
    })
  assert.deepEqual(actual.sort(), [...expected].map((name) => resolve(site, name)).sort())
  for (const name of audio) {
    const file = 'assets/audio/' + name + '.mp3'
    assert.deepEqual(
      readFileSync(join(site, file)),
      readFileSync(new URL('../' + file, import.meta.url))
    )
  }
})

test('output must be explicitly named and new', (t) => {
  const dir = temporary(t)
  assert.notEqual(run(dir).status, 0)
  mkdirSync(join(dir, 'site'))
  writeFileSync(join(dir, 'site', 'index.html'), 'unchanged')
  assert.notEqual(run(dir, 'site').status, 0)
  assert.equal(readFileSync(join(dir, 'site', 'index.html'), 'utf8'), 'unchanged')
  assert.deepEqual(readdirSync(join(dir, 'site')), ['index.html'])
  symlinkSync('site', join(dir, 'alias'))
  assert.notEqual(run(dir, 'alias').status, 0)
})

test('unknown files stay private and required inputs cannot be links or missing', (t) => {
  const dir = temporary(t)
  const source = join(dir, 'source')
  const built = run(dir, 'source')
  assert.equal(built.status, 0, built.stderr)
  mkdirSync(join(source, 'scripts'))
  const copy = join(source, 'scripts/build-pages.mjs')
  copyFileSync(script, copy)
  const invoke = (out) => spawnSync(process.execPath, [copy, out], { cwd: dir, encoding: 'utf8' })
  const decoys = [
    '.env',
    'assets/audio/private.mp3',
    'src/ui/notes.js',
    'src/main.test.mjs',
    'README.md',
  ]
  for (const file of decoys) writeFileSync(join(source, file), 'private')
  const result = invoke('clean')
  assert.equal(result.status, 0, result.stderr)
  for (const file of decoys) assert.ok(!existsSync(join(dir, 'clean', file)))
  for (const name of ['assets/audio', 'index.html']) {
    const path = join(source, name)
    renameSync(path, path + '.bak')
    assert.notEqual(invoke('missing').status, 0)
    assert.ok(!existsSync(join(dir, 'missing')))
    symlinkSync(path + '.bak', path)
    const denied = invoke('linked')
    assert.notEqual(denied.status, 0)
    assert.match(denied.stderr, /Refusing symlink/)
    assert.ok(!existsSync(join(dir, 'linked')))
    rmSync(path)
    renameSync(path + '.bak', path)
  }
})

test('game and credits links stay inside the Emberbound project site', (t) => {
  const dir = temporary(t)
  const result = run(dir, 'emberbound')
  assert.equal(result.status, 0, result.stderr)
  const base = new URL('https://timabessilin.github.io/emberbound/')
  for (const page of ['index.html', 'credits.html']) {
    const html = readFileSync(join(dir, 'emberbound', page), 'utf8')
    for (const [, value] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
      const url = new URL(value, new URL(page, base))
      if (url.origin !== base.origin) {
        assert.equal(page, 'credits.html')
        assert.equal(url.protocol, 'https:')
        continue
      }
      assert.ok(url.pathname.startsWith(base.pathname), value)
      const file = url.pathname.slice(base.pathname.length) || 'index.html'
      assert.ok(existsSync(join(dir, 'emberbound', file)), value)
    }
  }
})
