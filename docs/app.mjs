import { factorial, permutation, replay, forecast } from './math.mjs'

const $ = (id) => document.getElementById(id)
const shapes = {
  Coin: '<ellipse cx="22" cy="24" rx="16" ry="19"/><path d="M22 5h4a16 19 0 0 1 0 38h-4M17 17v14m10-14v14M17 24h10"/>',
  d4: 'M24 4 3 38l28 6 14-9ZM24 4l7 40',
  d6: 'M24 3 43 14v21L24 45 5 35V14ZM5 14l19 11 19-11M24 25v20',
  '2×d6':
    'M15 5 28 12v15l-13 7L2 27V12ZM2 12l13 7 13-7M15 19v15M28 17l5-3 13 7v15l-13 7-13-7v-5M28 25l5 3 13-7M33 28v15',
  d8: 'M24 2 43 19 40 31 24 46 8 31 5 19ZM5 19l35 12L24 2 8 31l35-12',
  d10: 'M24 3 45 22 40 33 24 45 6 32 3 22ZM3 22l13 9 20-6 9-3M16 31 24 3l12 22-12 20Z',
  d12: 'M24 3 40 10 46 28 34 43H14L2 28 8 10ZM24 11l13 10-5 15H16l-5-15ZM24 3v8M8 10l3 11-9 7M40 10l-3 11 9 7M16 36l-2 7M32 36l2 7',
  d20: 'M24 2 44 14v21L24 46 4 35V14ZM24 2 11 30h26ZM4 14l40 0M4 35l7-5 13 16 13-16 7 5M11 30 4 14m33 16 7-16',
}
const modes = {
  Number: 'M17 5 11 43M35 5 29 43M6 17h37M4 31h37',
  Pick: 'M8 4 40 25 26 27 35 41 28 45 19 31 10 41Z',
  Shuffle: 'M3 11h7c12 0 15 26 27 26h8l-7-7m7 7-7 7M3 37h7q5 0 10-8m8-10q5-8 9-8h8l-7-7m7 7-7 7',
}
const defaults = { die: 'd6', mode: 'Number', from: '1', to: '100', items: '' }
const key = 'rolltopick.v1'
let settings = { ...defaults }
try {
  const saved = JSON.parse(localStorage.getItem(key))
  if (saved && Object.hasOwn(shapes, saved.die) && Object.hasOwn(modes, saved.mode))
    settings = { ...settings, ...saved }
} catch {}
let rolls = [],
  partial = [],
  proof = ''
const base = () =>
  settings.die === 'Coin' ? 2n : settings.die === '2×d6' ? 36n : BigInt(settings.die.slice(1))
const pad = (n) => String(n).padStart(2, '0')
const percent = (p) =>
  p === 1 ? '100%' : p >= 0.99995 ? '>99.99%' : p ? (100 * p).toFixed(2) + '%' : '0%'
const short = (n) =>
  String(n).length > 18 ? String(n).slice(0, 6) + '… (' + String(n).length + ' digits)' : String(n)
const svg = (path) =>
  '<svg viewBox="0 0 48 48" aria-hidden="true">' +
  (path.startsWith('<') ? path : '<path d="' + path + '"/>') +
  '</svg>'

function choices(id, field, options) {
  for (const [name, path] of Object.entries(options)) {
    const button = document.createElement('button')
    button.innerHTML = svg(path) + name
    button.onclick = () => {
      if (settings[field] === name) return
      settings[field] = name
      restart()
    }
    $(id).append(button)
  }
}
choices('dice', 'die', shapes)
choices('modes', 'mode', modes)
for (const field of ['from', 'to', 'items']) {
  $(field).oninput = () => {
    settings[field] = $(field).value
    restart()
  }
}
function restart() {
  $('rolls').replaceChildren()
  rolls = []
  partial = []
  for (const field of ['from', 'to', 'items']) $(field).value = settings[field]
  for (const button of document.querySelectorAll('#dice button, #modes button'))
    button.setAttribute('aria-pressed', [settings.die, settings.mode].includes(button.textContent))
  $('bounds').hidden = settings.mode !== 'Number'
  $('list').hidden = !$('bounds').hidden
  try {
    localStorage.setItem(key, JSON.stringify(settings))
    $('unsaved').hidden = true
  } catch {
    $('unsaved').hidden = false
  }
  render()
}
$('again').onclick = restart

function task() {
  const { mode, from, to, items } = settings
  if (mode === 'Number') {
    if (![from, to].every((v) => /^[+-]?\d+$/.test(v.trim()) && Number.isSafeInteger(Number(v))))
      throw Error('Enter two whole numbers within ±9,007,199,254,740,991.')
    const a = BigInt(from),
      b = BigInt(to)
    if (b < a) throw Error('The upper bound must be at least the lower bound.')
    return {
      target: b - a + 1n,
      rule: 'N = ' + b + ' − (' + a + ') + 1',
      describe: a + ' through ' + b,
      map: 'Result = ' + a + ' + rank',
      resolve: (rank) => String(a + rank),
    }
  }
  const lines = items
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean)
  const n = lines.length
  if (!n) throw Error('Enter at least one item to begin.')
  if (mode === 'Shuffle' && n > 1000) throw Error('Shuffle supports up to 1,000 items.')
  const describe = JSON.stringify(lines)
  if (mode === 'Pick')
    return {
      target: BigInt(n),
      rule: 'N = ' + n + ' rows',
      describe,
      map: 'Row = rank + 1',
      resolve: (rank) => lines[Number(rank)],
    }
  return {
    target: factorial(n),
    rule: 'N = ' + n + '!',
    describe,
    map: 'With m rows left, take row ⌊rank / (m−1)!⌋ + 1, remove it and keep rank mod (m−1)!. Repeat.',
    resolve: (rank) => permutation(lines, rank).join('\n'),
  }
}

const pips = ['5', '19', '159', '1379', '13579', '134679']
function faceLabel(n) {
  return base() === 2n ? ['Heads', 'Tails'][n - 1] : String(n)
}
function faceRow(index, slot, selected) {
  const position = index * (base() === 36n ? 2 : 1) + slot
  const existing = $('rolls').children[position]
  if (existing) {
    if (existing.dataset.face !== String(selected)) {
      existing.dataset.face = selected
      existing
        .querySelectorAll('button')
        .forEach((btn, i) => btn.setAttribute('aria-pressed', i + 1 === selected))
    }
    return
  }
  const row = document.createElement('div')
  row.dataset.face = selected
  row.className = 'row'
  const tag = pad(index + 1) + (base() === 36n ? 'AB'[slot] : '')
  const label = document.createElement('small')
  label.textContent = tag
  row.append(label)
  const grid = document.createElement('div')
  const sides = base() === 36n ? 6 : Number(base())
  grid.className = 'faces s' + sides
  for (let n = 1; n <= sides; n++) {
    const button = document.createElement('button')
    button.setAttribute('aria-label', 'Roll ' + tag + ', ' + faceLabel(n))
    button.setAttribute('aria-pressed', n === selected)
    button.title = faceLabel(n)
    if (sides === 6) {
      const dots = [...pips[n - 1]]
        .map(
          (p) =>
            '<circle cx="' +
            (10 + ((p - 1) % 3) * 14) +
            '" cy="' +
            (10 + Math.floor((p - 1) / 3) * 14) +
            '" r="4.3"/>',
        )
        .join('')
      button.innerHTML = svg(dots)
    } else button.textContent = faceLabel(n)
    button.onclick = () => {
      const faces = rolls[index] ?? partial
      faces[slot] = n
      if (index === rolls.length && faces[0] && (base() !== 36n || faces[1])) {
        rolls.push(faces)
        partial = []
      }
      render()
      const next = $('answer').hidden ? $('rolls').lastElementChild : $('answer')
      if (index >= rolls.length - 1) next?.scrollIntoView({ block: 'nearest' })
    }
    grid.append(button)
  }
  row.append(grid)
  $('rolls').append(row)
}

function render() {
  for (const id of ['stats', 'formula', 'notice', 'error', 'hint']) $(id).replaceChildren()
  $('manual').hidden = $('answer').hidden = true
  $('again').disabled = !rolls.length && !partial.length
  $('count').textContent = ''
  let job
  try {
    job = task()
  } catch (error) {
    $('error').textContent = error.message
    return
  }
  const { target, rule, map } = job
  const b = base()
  const { steps, result, range, value } = replay(target, b, rolls)
  const done = result !== null
  rolls.length = steps.length
  if (done) partial = []
  $('count').textContent = steps.length + ' entered'
  $('hint').textContent = done
    ? steps.length
      ? 'Select any previous face to correct a roll.'
      : 'Only one outcome. No rolls needed.'
    : b === 36n
      ? 'Assign dice A and B before rolling. Keep the same order.'
      : b === 2n
        ? 'Flip your coin and select the side facing up.'
        : 'Roll your ' +
          settings.die +
          ' and select the face showing.' +
          (b === 10n ? ' Count 0 as 10.' : '')
  const rows = done ? rolls : [...rolls, partial]
  const rowCount = rows.length * (b === 36n ? 2 : 1)
  while ($('rolls').childElementCount > rowCount) $('rolls').lastChild.remove()
  rows.forEach((faces, i) => {
    faceRow(i, 0, faces[0])
    if (b === 36n) faceRow(i, 1, faces[1])
  })
  const initial = forecast(target, b)
  if (partial.length)
    $('hint').textContent =
      'Enter die ' + (partial[0] ? 'B' : 'A') + '. Odds update after each complete pair.'
  const f = done ? initial : forecast(target, b, range)
  const next = f.minimum === 1 ? f.probability : 0
  const caption = done
    ? 'Completed'
    : 'Finish in ' + f.minimum + ' more roll' + (f.minimum === 1 ? '' : 's')
  $('stats').innerHTML = `
    <div class="metrics">
      <div><small>Minimum</small><strong>${initial.minimum}</strong> rolls</div>
      <div><small>Expected</small><strong>${initial.expected.toFixed(2)}</strong> rolls</div>
    </div>
    <div class="line"><span>${caption}</span><em>${percent(done ? 1 : f.probability)}</em></div>
    <div class="track"><div style="width:${done ? 100 : 100 * f.probability}%"></div></div>
    <div class="line"><span>${done ? 'Rolls used' : 'Finish on next roll'}</span>${done ? steps.length : percent(next)}</div>
    <div class="line"><span>Expected rolls left</span>${done ? '0' : f.expected.toFixed(2)}</div>
    ${done ? '' : '<p>' + short(f.accepted) + ' of ' + short(f.size) + ' states finish at the earliest opportunity.</p>'}`
  const encoding =
    b === 36n ? 'd = 6 × (A − 1) + B − 1' : b === 2n ? 'Heads = 0, Tails = 1' : 'd = face − 1'
  const last = steps.at(-1)
  const x = done && last ? last.x : value
  const formula = [
    rule + '  →  ' + short(target) + ' outcome' + (target === 1n ? '' : 's'),
    encoding,
    'Start with X = 0 and M = 1.',
    'X = previous X × ' + b + ' + d',
    'M = previous M × ' + b,
    'L = M − (M mod N)',
    ...(last
      ? ['Last roll: X = ' + short(last.x) + ', M = ' + short(last.size) + ', L = ' + short(last.limit)]
      : []),
    ...(!done ? ['Kept: X = ' + short(x) + ', M = ' + short(range)] : []),
    'If X < L, rank = X mod N.' + (done ? ' Rank = ' + short(result) + '.' : ''),
    'Otherwise subtract L from X and M, then roll again.',
    map,
  ]
  $('formula').textContent = (target === 1n ? ['N = 1, so rank = 0.', map] : formula).join('\n')
  if (done) {
    $('answer').hidden = false
    const output = job.resolve(result)
    $('result').textContent = output
    proof = [
      'RollToPick · ' + settings.mode + ' · ' + settings.die,
      job.describe,
      rule + ' = ' + target,
      encoding,
      'Start X = 0, M = 1. L = M − (M mod N).',
      ...steps.map(
        ({ faces, value, range, d, x, size, limit }, i) =>
          `#${i + 1} [${faces.map(faceLabel).join(', ')}] X = ${value} × ${b} + ${d} = ${x}, M = ${range} × ${b} = ${size}, L = ${limit}. ` +
          (x < limit ? 'Accept X < L.' : `Keep X − L = ${x - limit}, M − L = ${size - limit}.`),
      ),
      'Rank = ' + x + ' mod ' + target + ' = ' + result,
      map,
      'Result',
      output,
    ].join('\n')
  }
}
for (const id of ['copy', 'proof']) {
  $(id).onclick = async () => {
    const text = id === 'proof' ? proof : $('result').textContent
    try {
      await navigator.clipboard.writeText(text)
      $('notice').textContent = 'Copied.'
    } catch {
      $('manual').hidden = false
      $('manual').value = text
      $('manual').select()
      $('notice').textContent = 'Copy the selected text.'
    }
  }
}
restart()
