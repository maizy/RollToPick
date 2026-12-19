import test from 'node:test'
import assert from 'node:assert/strict'
import { digit, factorial, forecast, permutation, replay } from '../docs/math.mjs'

test('each stopping depth has equally many paths to each rank and a uniform remainder', () => {
  for (const base of [2n, 4n, 6n, 8n, 10n, 12n, 20n, 36n]) {
    const faces = Array.from({ length: Number(base) }, (_, i) =>
      base === 36n ? [1 + Math.floor(i / 6), 1 + (i % 6)] : [1 + i],
    )
    for (let target = 2n; target <= 32n; target++) {
      let pending = [[]]
      for (let depth = 1; depth <= 8 && pending.length; depth++) {
        const counts = Array(Number(target)).fill(0)
        const next = []
        const left = base ** BigInt(depth) % target
        for (const history of pending) {
          for (const face of faces) {
            const path = [...history, face]
            const { result, value, range } = replay(target, base, path)
            if (result === null) {
              assert.equal(range, left)
              assert.equal(value, BigInt(next.length))
              next.push(path)
            } else counts[Number(result)]++
          }
        }
        assert.equal(BigInt(next.length), left)
        assert.equal(new Set(counts).size, 1)
        pending = next
      }
    }
  }
})

test('reuse the six rejected states, then discard unused rolls after an edit', () => {
  assert.equal(replay(10n, 6n, [[6], [4], [4]]).result, 1n)
  const edited = replay(10n, 6n, [[3], [5], [4]])
  assert.equal(edited.result, 6n)
  assert.equal(edited.steps.length, 2)
  assert.equal(replay(1n, 6n, []).result, 0n)
  assert.equal(digit([3, 5], 36n), 16n)
  assert.throws(() => digit([7, 1], 36n))
})

test('expected rolls and probabilities include recycled states', () => {
  assert.equal(forecast(1n, 6n).expected, 0)
  assert.equal(forecast(36n, 6n).expected, 2)
  assert.ok(Math.abs(forecast(10n, 6n).expected - 2.2) < 1e-12)
  const f = forecast(100n, 6n)
  assert.equal(f.minimum, 3)
  assert.equal(f.accepted, 200n)
  assert.ok(Math.abs(f.probability - 200 / 216) < 1e-14)
  assert.equal(forecast(100n, 6n, 16n).minimum, 2)
  assert.equal(forecast(factorial(52), 6n).minimum, 88)
  assert.ok(Number.isFinite(forecast(factorial(200), 2n).expected))
})

test('unranking maps every rank to a different ordering', () => {
  const items = [...'abcdefg']
  const all = new Set()
  for (let i = 0n; i < factorial(items.length); i++) {
    const order = permutation(items, i)
    all.add(order.join(''))
    assert.deepEqual(order.sort(), items)
  }
  assert.equal(all.size, 5040)
  assert.deepEqual(permutation(['a', 'a', 'b'], 5n), ['b', 'a', 'a'])
})
