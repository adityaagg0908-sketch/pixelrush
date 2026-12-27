// Bind movement only for the active game. Keep each physical key separate so
// releasing one key never cancels another held key with the same action.
function gameKeys(actions, onPress, onRelease = () => {}) {
  const names = {
    a: 'left', arrowleft: 'left', d: 'right', arrowright: 'right',
    w: 'up', arrowup: 'up', s: 'down', arrowdown: 'down',
    ' ': 'jump', p: 'pause'
  }
  const held = new Map()
  const events = new AbortController()
  const options = {signal: events.signal}
  const id = e => e.code || e.key.toLowerCase()
  function release(e) {
    const key = id(e)
    if (held.delete(key)) onRelease()
  }
  function clear() {
    held.clear()
    onRelease()
  }
  function axis(negative, positive) {
    let value = 0
    for (const action of held.values()) {
      if (action === negative) value = -1
      if (action === positive) value = 1
    }
    return value
  }
  document.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing ||
        e.target?.matches?.('input,textarea,select,[contenteditable]')) return
    const action = names[e.key.toLowerCase()] || names[e.code?.replace(/^Key/, '').toLowerCase()]
    if (!actions.includes(action)) return
    e.preventDefault()
    const key = id(e)
    if (e.repeat || held.has(key)) return
    held.set(key, action)
    onPress(action)
  }, options)
  document.addEventListener('keyup', release, options)
  window.addEventListener('blur', clear, options)
  document.addEventListener('visibilitychange', clear, options)
  return {
    horizontal: () => axis('left', 'right'),
    throttle: () => axis('down', 'up'),
    clear,
    dispose() { events.abort(); held.clear() }
  }
}

// A discrete first step makes very short taps work. Held directions repeat
// independently of the keyboard's OS-level repeat delay.
function stepKeys(actions, move, pause) {
  let repeat, current
  function reset() {
    clearTimeout(repeat)
    current = null
  }
  function step(action, delay) {
    reset()
    current = action
    move(action)
    if (current === action) repeat = setTimeout(() => step(action, 115), delay)
  }
  const keys = gameKeys(actions, action => {
    if (action === 'pause') return pause()
    step(action, 210)
  }, () => {
    if (!current) return
    const x = keys.horizontal(), y = keys.throttle()
    const next = x < 0 ? 'left' : x > 0 ? 'right' : y > 0 ? 'up' : y < 0 ? 'down' : null
    if (!next) reset()
    else if (current !== next) step(next, 210)
  })
  return {
    clear() { reset(); keys.clear() },
    dispose() { reset(); keys.dispose() }
  }
}

function showKeys(container, game) {
  const hints = {
    0: [['A D','Steer'],['W','Boost'],['S','Brake']],
    2: [['W A S D','Turn']],
    4: [['A D','Dodge']],
    5: [['A D','Aim']],
    6: [['A D','Move'],['W','Jump']],
    7: [['A D','Paddle']],
    8: [['A D','Steer'],['W','Bounce']],
    12: [['W A S D','Move']]
  }
  if (!hints[game]) return
  const line = document.createElement('div')
  line.className = 'key-guide'
  for (const [letters,label] of hints[game]) {
    const group = document.createElement('span')
    for (const letter of letters.split(' ')) {
      const key = document.createElement('kbd')
      key.textContent = letter
      group.append(key)
    }
    group.append(label)
    line.append(group)
  }
  const tips = {
    0: 'Swipe to steer · Hold a swipe up for boost or down to brake',
    2: 'Swipe to turn · Keep sliding to turn again',
    4: 'Swipe left or right to dodge',
    5: 'Drag across the screen to aim',
    6: 'Drag to move · Tap to jump or double jump',
    7: 'Drag across the screen to move the paddle',
    8: 'Drag to steer · Tap to bounce',
    12: 'Swipe to move · Hold to keep going'
  }
  const tip = document.createElement('div')
  tip.className = 'touch-guide'
  tip.textContent = tips[game]
  container.append(line, tip)
}

// Track each contact until release, even outside the playfield. A cancelled
// contact never triggers a tap, and no held input survives pause or blur.
function gamePointers(element, start, drag, end) {
  const contacts = new Map()
  const events = new AbortController()
  const opt = {signal: events.signal}
  function finish(e) {
    const p = contacts.get(e.pointerId)
    if (!p) return
    contacts.delete(e.pointerId)
    end(p, e.type === 'pointerup' ? e : null)
  }
  function clear() {
    for (const p of contacts.values()) end(p, null)
    contacts.clear()
  }
  element.addEventListener('pointerdown', e => {
    if (e.button !== 0) return
    const p = {x: e.clientX, y: e.clientY}
    if (start(p, e, contacts.size) === false) return
    e.preventDefault()
    contacts.set(e.pointerId, p)
    element.setPointerCapture(e.pointerId)
  }, opt)
  element.addEventListener('pointermove', e => {
    const p = contacts.get(e.pointerId)
    if (p) drag(p, e)
  }, opt)
  for (const type of ['pointerup','pointercancel','lostpointercapture'])
    element.addEventListener(type, finish, opt)
  element.addEventListener('contextmenu', e => e.preventDefault(), opt)
  window.addEventListener('blur', clear, opt)
  window.addEventListener('resize', clear, opt)
  document.addEventListener('visibilitychange', clear, opt)
  return {clear, dispose() { events.abort(); clear() }}
}

// Directions follow the same left, up, down, right order as the keyboard.
// Turn as soon as the finger crosses the threshold, including mid-swipe.
function swipeGame(element, {move, tap, throttle, repeat = false, paused = () => false}) {
  let timer
  function drag(p, e) {
    const x = e.clientX - p.x, y = e.clientY - p.y
    if (paused() || Math.max(Math.abs(x), Math.abs(y)) < 14) return
    const k = Math.abs(x) > Math.abs(y) ? (x < 0 ? 0 : 3) : (y < 0 ? 1 : 2)
    p.x = e.clientX
    p.y = e.clientY
    if (p.last === k) return
    p.last = k
    clearTimeout(timer)
    if (throttle && (k === 1 || k === 2)) {
      throttle(k === 1 ? 1 : -1)
      return
    }
    function step(delay) {
      move(k)
      if (repeat && p.last === k) timer = setTimeout(() => step(115), delay)
    }
    step(230)
  }
  return gamePointers(element, (p, e, count) => !count && !paused(), drag, (p, e) => {
    if (e) {
      drag(p, e)
      if (p.last == null && !paused()) tap?.(e)
    }
    p.last = null
    clearTimeout(timer)
    throttle?.(0)
  })
}
