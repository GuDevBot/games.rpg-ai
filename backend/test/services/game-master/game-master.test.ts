// For more information about this file see https://dove.feathersjs.com/guides/cli/service.test.html
import assert from 'assert'
import { app } from '../../../src/app'
import { GameMasterService } from '../../../src/services/game-master/game-master.class'

describe('game-master service', () => {
  it('registered the service', () => {
    const service = app.service('game-master')

    assert.ok(service, 'Registered the service')
  })

  it('narrates using the character sheet sent with the action', async () => {
    const service = new GameMasterService()
    const result = await service.create({
      action: 'I open the ancient door',
      character: {
        name: 'Aragorn',
        class: 'Ranger',
        level: 4,
        hp: 18,
        attributes: { forca: 16, destreza: 14 }
      }
    })

    assert.ok(result.response.includes('I open the ancient door'))
    assert.ok(result.response.includes('Aragorn'))
    assert.ok(result.response.includes('Ranger'))
    assert.ok(result.response.includes('Level: 4'))
    assert.ok(result.response.includes('HP: 18'))
    assert.ok(result.response.includes('forca=16'))
    assert.ok(result.response.includes('destreza=14'))
  })

  it('reads the current character sheet by characterId', async () => {
    const sheet = {
      _id: 'char-1',
      name: 'Legolas',
      class: 'Archer',
      level: 3,
      hp: 12,
      attributes: { destreza: 18 }
    }
    let requestedId: string | undefined
    const fakeApp = {
      service: (name: string) => {
        assert.strictEqual(name, 'characters')
        return {
          get: async (id: string) => {
            requestedId = id
            return sheet
          }
        }
      }
    } as any

    const service = new GameMasterService(fakeApp)
    const result = await service.create({
      action: 'I shoot the orc',
      characterId: 'char-1'
    })

    assert.strictEqual(requestedId, 'char-1')
    assert.ok(result.response.includes('Legolas'))
    assert.ok(result.response.includes('HP: 12'))
    assert.ok(result.response.includes('destreza=18'))
  })

  it('reads the authenticated player character when no sheet is sent', async () => {
    const fakeApp = {
      service: () => ({
        find: async () => ({
          data: [
            {
              name: 'Gimli',
              class: 'Warrior',
              hp: 22,
              attributes: { forca: 17 }
            }
          ]
        })
      })
    } as any

    const service = new GameMasterService(fakeApp)
    const result = await service.create(
      { action: 'I raise my axe' },
      { user: { _id: 'user-1' } } as any
    )

    assert.ok(result.response.includes('Gimli'))
    assert.ok(result.response.includes('Warrior'))
    assert.ok(result.response.includes('HP: 22'))
    assert.ok(result.response.includes('forca=17'))
  })

  it('propagates errors when the requested character cannot be loaded', async () => {
    const fakeApp = {
      service: () => ({
        get: async () => {
          throw new Error('Character not found')
        }
      })
    } as any

    const service = new GameMasterService(fakeApp)

    await assert.rejects(
      service.create({ action: 'I look around', characterId: 'missing' }),
      /Character not found/
    )
  })
})
