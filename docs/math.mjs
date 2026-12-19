export function factorial(n) {
  let total = 1n
  for (let i = 2n; i <= n; i++) total *= i
  return total
}

export function permutation(items, rank) {
  const pool = [...items]
  const order = []
  let block = factorial(pool.length)
  while (pool.length) {
    block /= BigInt(pool.length)
    const index = Number(rank / block)
    order.push(pool.splice(index, 1)[0])
    rank %= block
  }
  return order
}

export function digit(faces, base) {
  if (base === 36n) {
    if (faces.length !== 2) throw RangeError('Two dice required')
    return digit([faces[0]], 6n) * 6n + digit([faces[1]], 6n)
  }
  const face = BigInt(faces[0])
  if (face < 1n || face > base) throw RangeError('Invalid face')
  return face - 1n
}

// Conditional on continuing, value is uniform in [0, range).
export function replay(target, base, rolls) {
  if (target < 1n || base < 2n) throw RangeError('Invalid parameters')
  let range = 1n
  let value = 0n
  const steps = []
  let result = target === 1n ? 0n : null
  for (const faces of rolls) {
    if (result !== null) break
    const d = digit(faces, base)
    const x = value * base + d
    const size = range * base
    const limit = size - (size % target)
    steps.push({ faces, value, range, d, x, size, limit })
    if (x < limit) result = x % target
    else {
      value = x - limit
      range = size - limit
    }
  }
  return { steps, range, value, result }
}

function ratio(a, b) {
  return Number((a * 10n ** 16n) / b) / 1e16
}

export function forecast(target, base, range = 1n) {
  let size = range
  let minimum = 0
  while (size < target) {
    minimum++
    size *= base
  }
  const accepted = size - (size % target)
  // E[T] = sum P(T > k). After the earliest finish, the remaining
  // probabilities are bounded by a geometric series with ratio 1/base.
  let expected = minimum
  let remaining = size % target
  for (let total = size; remaining && total < target * 10n ** 15n; total *= base) {
    expected += ratio(remaining, total)
    remaining = (remaining * base) % target
  }
  return { minimum, expected, size, accepted, probability: ratio(accepted, size) }
}
