const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const vm = require('node:vm')
const { DatabaseSync } = require('node:sqlite')

const source = fs.readFileSync('public/_worker.js', 'utf8').replace('export default', 'globalThis.worker =')
const context = vm.createContext({ URL, Response, AbortSignal, Date, Set, crypto, TextEncoder, Uint8Array, fetch: async () => { throw Error('unexpected upstream') } })
vm.runInContext(source, context)

// D1's API on real SQLite, with the real migration.
function database() {
  const db = new DatabaseSync(':memory:')
  db.exec(fs.readFileSync('migrations/0001_wallet_submissions.sql', 'utf8'))
  const prepare = (sql, args = []) => ({
    bind: (...values) => prepare(sql, values),
    run: async () => { const s = db.prepare(sql); if (/RETURNING/.test(sql)) return { results: s.all(...args) }; return { meta: { changes: Number(s.run(...args).changes) } } },
  })
  return { prepare, batch: async list => { const out = []; for (const s of list) out.push(await s.run()); return out }, rows: () => db.prepare('SELECT address FROM wallet_submissions').all().map(r => r.address), limits: () => db.prepare('SELECT * FROM submission_limits').all() }
}
const wallet = n => '0x' + n.toString(16).padStart(40, '0')
const send = (DB, body, { ip = '203.0.113.1', headers = {}, method = 'POST' } = {}) => context.worker.fetch(new Request('https://site.test/api/submit-wallet', { method, headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': ip, ...headers }, body: method === 'POST' ? (typeof body === 'string' ? body : JSON.stringify(body)) : undefined }), { DB })

test('saves an address once, whatever its letter case', async () => {
  const DB = database(), address = '0xAbCdef0000000000000000000000000000000001'
  assert.deepEqual(await (await send(DB, { address })).json(), { status: 'added' })
  assert.deepEqual(await (await send(DB, { address: address.toLowerCase() })).json(), { status: 'exists' })
  assert.deepEqual(DB.rows(), [address.toLowerCase()])
})

test('rejects bad input, other sites and reads', async () => {
  const DB = database()
  for (const body of [{ address: 'abc' }, { address: wallet(1) + '0' }, {}, 'null', '{']) assert.equal((await send(DB, body)).status, 400)
  assert.equal((await send(DB, { address: wallet(1) }, { headers: { Origin: 'https://evil.test' } })).status, 403)
  assert.equal((await send(DB, { address: wallet(1), x: 'x'.repeat(2000) })).status, 413)
  assert.equal((await send(DB, null, { method: 'GET' })).status, 405)
  assert.deepEqual(DB.rows(), [])
})

test('ignores bots that fill the hidden field', async () => {
  const DB = database()
  assert.equal((await send(DB, { address: wallet(1), website: 'spam' })).status, 200)
  assert.deepEqual(DB.rows(), [])
})

test('limits one IP per hour without storing the IP', async () => {
  const DB = database()
  for (let i = 1; i <= 20; i++) assert.equal((await send(DB, { address: wallet(i) })).status, 200)
  assert.equal((await send(DB, { address: wallet(21) })).status, 429)
  assert.equal((await send(DB, { address: wallet(22) }, { ip: '203.0.113.2' })).status, 200)
  assert.equal(DB.rows().length, 21)
  assert.ok(!JSON.stringify(DB.limits()).includes('203.0.113'))
})

test('says submissions are closed when no database is connected', async () => {
  const response = await send(undefined, { address: wallet(1) })
  assert.equal(response.status, 503)
  assert.deepEqual(await response.json(), { error: 'Submissions are not open yet.' })
})

test('hidden pages are out of the menu and the build', () => {
  const nav = fs.readFileSync('src/app/components/SiteNav.tsx', 'utf8')
  for (const page of ['eligibility', 'wallet-tracker', 'trading']) {
    assert.ok(!nav.includes('/' + page))
    assert.ok(!fs.existsSync('src/app/' + page))
  }
})
