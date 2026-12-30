const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const vm = require('node:vm')
const ts = require('typescript')
const layout = fs.readFileSync('src/app/layout.tsx', 'utf8')

const compile = file => ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.React, esModuleInterop: true } }).outputText

// Runs the real provider and controls on a minimal hook runtime and a fake audio element.
function mount({ storage = {}, autoplayAllowed = false } = {}) {
  let slots = [], cursor = 0, effects = [], dirty = false, context
  const slot = init => { const i = cursor++; if (!(i in slots)) slots[i] = init(); return [slots[i], i] }
  const changed = (a, b) => !a || !b || a.some((v, i) => !Object.is(v, b[i]))
  const React = {
    createElement: (type, props, ...children) => ({ type, props: { ...props, children } }),
    createContext: () => ({ Provider: 'provider' }),
    useContext: () => context,
    useRef: v => slot(() => ({ current: v }))[0],
    useState: v => { const [value, i] = slot(() => v); return [value, n => { const next = typeof n === 'function' ? n(slots[i]) : n; if (!Object.is(next, slots[i])) { slots[i] = next; dirty = true } }] },
    useCallback: (fn, deps) => { const [s] = slot(() => ({})); if (changed(s.deps, deps)) { s.fn = fn; s.deps = deps } return s.fn },
    useEffect: (fn, deps) => { const [s] = slot(() => ({})); if (changed(s.deps, deps)) { s.deps = deps; effects.push(fn) } },
  }
  React.default = React
  let gestured = autoplayAllowed
  const audio = { paused: true, style: {}, on: {}, addEventListener(n, f) { (this.on[n] ||= []).push(f) }, emit(n) { setImmediate(() => (this.on[n] || []).forEach(f => f())) }, load() { this.paused = true },
    play() { if (!gestured) return Promise.reject(Error('NotAllowedError')); if (this.paused) { this.paused = false; this.emit('play') } return Promise.resolve() },
    pause() { if (!this.paused) { this.paused = true; this.emit('pause') } } }
  const listeners = {}
  class Element { constructor(inside) { this.inside = inside } closest() { return this.inside ? this : null } }
  const env = { React, console: { debug() {} }, Element, document: { createElement: () => audio, body: { appendChild() {} } }, window: { addEventListener: (n, f) => { listeners[n] = f }, removeEventListener() {} },
    localStorage: { getItem: k => storage[k] ?? null, setItem: (k, v) => { storage[k] = v }, removeItem: k => { delete storage[k] } } }
  const load = (file, deps) => { const module = { exports: {} }; vm.runInNewContext(compile(file), { ...env, module, exports: module.exports, require: n => deps[n] }); return module.exports }
  const audioModule = load('src/app/lib/AudioContext.tsx', { react: React })
  const Controls = load('src/app/components/GlobalMusicControls.tsx', { react: React, '../lib/AudioContext': audioModule, './GlobalMusicControls.module.css': { default: {} } }).default
  let tree
  const render = () => { do { dirty = false; cursor = 0; context = audioModule.AudioProvider({ children: null }).props.value; tree = Controls(); const run = effects; effects = []; run.forEach(f => f()) } while (dirty) }
  const settle = async () => { for (let i = 0; i < 5; i++) { await new Promise(setImmediate); render() } }
  const find = (label, node = tree) => { if (!node?.props) return; if (node.props['aria-label'] === label) return node; for (const c of node.props.children.flat()) { const hit = find(label, c); if (hit) return hit } }
  const press = async (label, event = 'pointerdown') => { gestured = true; listeners[event]({ target: new Element(true) }); await settle(); find(label).props.onClick(); await settle() }
  render()
  return { audio, storage, settle, find, press, tapPage: async () => { gestured = true; listeners.pointerdown({ target: new Element(false) }); await settle() }, isOn: () => find('Music').props['aria-pressed'], text: () => find('Music').props.children.join('') }
}

test('global music controls share root audio provider across routes', () => {
  assert.match(layout, /<AudioProvider>[\s\S]*<GlobalMusicControls\s*\/>[\s\S]*\{children\}[\s\S]*<\/AudioProvider>/)
})

test('volume starts at 50% and the slider keeps its value when the panel reopens', async () => {
  const m = mount(); await m.settle()
  assert.equal(m.audio.volume, 0.5)
  await m.press('Music settings')
  assert.equal(m.find('Music volume').props.value, 0.5)
  m.find('Music volume').props.onChange({ target: { value: '0.2' } }); await m.settle()
  assert.equal(m.audio.volume, 0.2)
  await m.press('Music settings'); await m.press('Music settings')
  assert.equal(m.find('Music volume').props.value, 0.2)
})

test('one press turns blocked music on, the next turns it off', async () => {
  for (const event of ['pointerdown', 'keydown']) {
    const m = mount(); await m.settle()
    assert.equal(m.find('Music'), undefined) // only the icon shows until it is pressed
    await m.press('Music settings', event)
    assert.equal(m.text(), 'MUSIC OFF')
    await m.press('Music', event)
    assert.equal(m.audio.paused, false); assert.equal(m.isOn(), true); assert.equal(m.text(), 'MUSIC ON')
    await m.press('Music', event)
    assert.equal(m.audio.paused, true); assert.equal(m.text(), 'MUSIC OFF')
  }
})

test('opening settings does not start music', async () => {
  const m = mount(); await m.settle(); await m.press('Music settings')
  assert.equal(m.audio.paused, true)
})

test('off survives page taps, track changes and a reload; on clears it', async () => {
  const m = mount({ autoplayAllowed: true }); await m.settle(); await m.press('Music settings')
  assert.equal(m.isOn(), true)
  await m.press('Music'); await m.tapPage()
  await m.press('Next track')
  assert.equal(m.audio.paused, true)
  const again = mount({ storage: m.storage, autoplayAllowed: true }); await again.settle(); await again.tapPage(); await again.press('Music settings')
  assert.equal(again.audio.paused, true); assert.equal(again.text(), 'MUSIC OFF')
  await again.press('Music')
  assert.equal(again.isOn(), true)
  const third = mount({ storage: again.storage, autoplayAllowed: true }); await third.settle()
  assert.equal(third.audio.paused, false)
})

test('first tap elsewhere still starts music when it was never turned off', async () => {
  const m = mount(); await m.settle(); await m.tapPage()
  assert.equal(m.audio.paused, false)
})
