// For more information about this file see https://dove.feathersjs.com/guides/cli/service.test.html
import assert from 'assert'
import { app } from '../../../src/app'
import { applyCharacterDefaults } from '../../../src/services/characters/characters'
import { charactersDataValidator } from '../../../src/services/characters/characters.schema'
import {
  DEFAULT_MAX_HP,
  HEALING_POTION_ID
} from '../../../src/services/inventory/inventory.items'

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

    it('accepts hp, maxHp and inventory on character creation', async () => {
      const character = await charactersDataValidator({
        name: 'Aria',
        class: 'Ranger',
        hp: 40,
        maxHp: 80,
        inventory: [HEALING_POTION_ID]
      })

      assert.deepStrictEqual(character, {
        name: 'Aria',
        class: 'Ranger',
        hp: 40,
        maxHp: 80,
        inventory: [HEALING_POTION_ID]
      })
    })

    it('rejects invalid hp, maxHp and inventory', async () => {
      await assert.rejects(
        charactersDataValidator({ name: 'Aria', class: 'Ranger', hp: -1 })
      )
      await assert.rejects(
        charactersDataValidator({ name: 'Aria', class: 'Ranger', maxHp: 0 })
      )
      await assert.rejects(
        charactersDataValidator({ name: 'Aria', class: 'Ranger', inventory: [1] })
      )
    })
  })

  describe('applyCharacterDefaults', () => {
    it('gives new characters full HP and a starting healing potion', () => {
      assert.deepStrictEqual(applyCharacterDefaults({ name: 'Aria', class: 'Ranger' }), {
        name: 'Aria',
        class: 'Ranger',
        hp: DEFAULT_MAX_HP,
        maxHp: DEFAULT_MAX_HP,
        inventory: [HEALING_POTION_ID]
      })
    })

    it('keeps explicitly provided values and defaults HP to maxHp', () => {
      assert.deepStrictEqual(
        applyCharacterDefaults({
          name: 'Aria',
          class: 'Ranger',
          maxHp: 60,
          inventory: []
        }),
        {
          name: 'Aria',
          class: 'Ranger',
          hp: 60,
          maxHp: 60,
          inventory: []
        }
      )
    })
  })
})
