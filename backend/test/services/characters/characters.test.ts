// For more information about this file see https://dove.feathersjs.com/guides/cli/service.test.html
import assert from 'assert'
import { app } from '../../../src/app'
import { charactersDataValidator } from '../../../src/services/characters/characters.schema'

describe('characters service', () => {
  it('registered the service', () => {
    const service = app.service('characters')

    assert.ok(service, 'Registered the service')
  })

  describe('charactersDataValidator', () => {
    it('accepts a character without level', async () => {
      const character = await charactersDataValidator({
        name: 'Aragorn',
        class: 'Ranger'
      })

      assert.deepStrictEqual(character, {
        name: 'Aragorn',
        class: 'Ranger'
      })
    })

    it('accepts a character with a valid integer level', async () => {
      const character = await charactersDataValidator({
        name: 'Gimli',
        class: 'Warrior',
        level: 1
      })

      assert.deepStrictEqual(character, {
        name: 'Gimli',
        class: 'Warrior',
        level: 1
      })
    })

    it('rejects a level lower than 1', async () => {
      await assert.rejects(
        charactersDataValidator({
          name: 'Legolas',
          class: 'Archer',
          level: 0
        })
      )
    })

    it('accepts hp, maxHp and inventory items', async () => {
      const character = await charactersDataValidator({
        name: 'Aragorn',
        class: 'Ranger',
        hp: 40,
        maxHp: 100,
        inventory: [{ name: 'Poção de Cura', quantity: 1 }]
      })

      assert.deepStrictEqual(character, {
        name: 'Aragorn',
        class: 'Ranger',
        hp: 40,
        maxHp: 100,
        inventory: [{ name: 'Poção de Cura', quantity: 1 }]
      })
    })

    it('rejects invalid hp and inventory quantities', async () => {
      await assert.rejects(
        charactersDataValidator({
          name: 'Legolas',
          class: 'Archer',
          hp: -1
        })
      )

      await assert.rejects(
        charactersDataValidator({
          name: 'Legolas',
          class: 'Archer',
          inventory: [{ name: 'Poção de Cura', quantity: 0 }]
        })
      )
    })

    it('rejects a non-integer level', async () => {
      await assert.rejects(
        charactersDataValidator({
          name: 'Legolas',
          class: 'Archer',
          level: 1.5
        })
      )

      await assert.rejects(
        charactersDataValidator({
          name: 'Legolas',
          class: 'Archer',
          level: '1'
        })
      )
    })
  })
})
