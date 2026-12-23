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
  container.append(line)
}
