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

    it('accepts a character sheet with hp and attributes', async () => {
      const character = await charactersDataValidator({
        name: 'Aragorn',
        class: 'Ranger',
        level: 4,
        hp: 0,
        attributes: {
          forca: 16,
          destreza: 14,
          constituicao: 15,
          inteligencia: 12,
          sabedoria: 13,
          carisma: 11
        }
      })

      assert.deepStrictEqual(character, {
        name: 'Aragorn',
        class: 'Ranger',
        level: 4,
        hp: 0,
        attributes: {
          forca: 16,
          destreza: 14,
          constituicao: 15,
          inteligencia: 12,
          sabedoria: 13,
          carisma: 11
        }
      })
    })

    it('rejects a negative hp', async () => {
      await assert.rejects(
        charactersDataValidator({
          name: 'Aragorn',
          class: 'Ranger',
          hp: -1
        })
      )
    })

    it('rejects a non-integer hp', async () => {
      await assert.rejects(
        charactersDataValidator({
          name: 'Aragorn',
          class: 'Ranger',
          hp: 5.5
        })
      )

      await assert.rejects(
        charactersDataValidator({
          name: 'Aragorn',
          class: 'Ranger',
          hp: '5'
        })
      )
    })

    it('rejects non-integer or negative attributes', async () => {
      await assert.rejects(
        charactersDataValidator({
          name: 'Aragorn',
          class: 'Ranger',
          attributes: { forca: 1.5 }
        })
      )

      await assert.rejects(
        charactersDataValidator({
          name: 'Aragorn',
          class: 'Ranger',
          attributes: { forca: -1 }
        })
      )
    })
  })
})
