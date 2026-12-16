import assert from 'assert'
import { rollD20 } from '../../../src/services/game-master/dice'

describe('rollD20', () => {
  it('never returns a result below 1 with a negative modifier', () => {
    let sawClampedResult = false
    for (let i = 0; i < 1000; i++) {
      const result = rollD20(-5)

      assert.ok(Number.isInteger(result), 'Result should be an integer')
      assert.ok(result >= 1, `Expected result >= 1, got ${result}`)
      assert.ok(result <= 15, `Expected result <= 15, got ${result}`)
      if (result === 1) sawClampedResult = true
    }

    assert.ok(sawClampedResult, 'Expected at least one roll clamped to 1')
  })

  it('applies positive modifiers correctly within 1000 rolls', () => {
    for (let i = 0; i < 1000; i++) {
      const result = rollD20(3)

      assert.ok(result >= 4, `Expected result >= 4, got ${result}`)
      assert.ok(result <= 23, `Expected result <= 23, got ${result}`)
    }
  })

  it('keeps unmodified rolls between 1 and 20', () => {
    for (let i = 0; i < 1000; i++) {
      const result = rollD20()

      assert.ok(result >= 1, `Expected result >= 1, got ${result}`)
      assert.ok(result <= 20, `Expected result <= 20, got ${result}`)
    }
  })

  it('clamps the minimum to 1 when the raw roll plus modifier is negative', () => {
    assert.strictEqual(
      rollD20(-10, () => 0),
      1
    )
    assert.strictEqual(
      rollD20(-10, () => 0.2),
      1
    )
  })
})
