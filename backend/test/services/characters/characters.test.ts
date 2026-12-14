// For more information about this file see https://dove.feathersjs.com/guides/cli/service.test.html
import assert from 'assert'
import { app } from '../../../src/app'
import { charactersDataValidator } from '../../../src/services/characters/characters.schema'

describe('characters service', () => {
  it('registered the service', () => {
    const service = app.service('characters')

    assert.ok(service, 'Registered the service')
  })

  it('validates character creation without level', async () => {
    const character = await charactersDataValidator({
      name: 'Aragorn',
      class: 'Ranger'
    })

    assert.deepStrictEqual(character, {
      name: 'Aragorn',
      class: 'Ranger'
    })
  })

  it('validates character creation with an integer level >= 1', async () => {
    const character = await charactersDataValidator({
      name: 'Aragorn',
      class: 'Ranger',
      level: 5
    })

    assert.deepStrictEqual(character, {
      name: 'Aragorn',
      class: 'Ranger',
      level: 5
    })
  })

  it('rejects a level lower than 1', async () => {
    await assert.rejects(
      charactersDataValidator({
        name: 'Aragorn',
        class: 'Ranger',
        level: 0
      })
    )
  })

  it('rejects a non-integer level', async () => {
    await assert.rejects(
      charactersDataValidator({
        name: 'Aragorn',
        class: 'Ranger',
        level: 1.5
      })
    )
  })
})
