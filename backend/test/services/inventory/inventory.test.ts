import assert from 'assert'
import { BadRequest, NotAuthenticated, NotFound } from '@feathersjs/errors'

import { app } from '../../../src/app'
import type { Application } from '../../../src/declarations'
import { GameMasterService } from '../../../src/services/game-master/game-master.class'
import { InventoryService } from '../../../src/services/inventory/inventory.class'
import { HEALING_POTION_ID } from '../../../src/services/inventory/inventory.items'
import { useItemDataValidator } from '../../../src/services/inventory/inventory.schema'

const characterId = '507f1f77bcf86cd799439011'
const ownerId = '507f1f77bcf86cd799439012'
const otherUserId = '507f1f77bcf86cd799439013'

const createTestContext = (overrides: Record<string, any> = {}) => {
  let stored: any = {
    _id: characterId,
    name: 'Aria',
    class: 'Ranger',
    level: 1,
    hp: 30,
    maxHp: 100,
    inventory: [HEALING_POTION_ID],
    userId: ownerId,
    ...overrides
  }
  let patchCalls = 0

  const characters = {
    async find(params: any) {
      const { _id, userId } = params.query
      const matches = String(stored._id) === String(_id) && String(stored.userId) === String(userId)
      const data = matches ? [stored] : []
      return params.paginate === false ? data : { total: data.length, limit: 10, skip: 0, data }
    },
    async patch(_id: string, data: any) {
      patchCalls += 1
      stored = { ...stored, ...data }
      return stored
    }
  }
  const gameMaster = new GameMasterService()
  const fakeApp = {
    service: (name: string) => {
      if (name === 'characters') return characters
      if (name === 'game-master') return gameMaster
      throw new Error(`Unexpected service ${name}`)
    }
  } as unknown as Application

  return {
    service: new InventoryService(fakeApp),
    params: { user: { _id: ownerId } } as any,
    getStored: () => stored,
    getPatchCalls: () => patchCalls
  }
}

describe('inventory service', () => {
  it('registered the service', () => {
    const service = app.service('inventory')

    assert.ok(service, 'Registered the service')
  })

  describe('find', () => {
    it('lists the character inventory and HP', async () => {
      const { service, params } = createTestContext({
        inventory: [HEALING_POTION_ID, HEALING_POTION_ID]
      })

      const inventory = await service.find({ ...params, query: { characterId } })

      assert.strictEqual(inventory.characterId, characterId)
      assert.strictEqual(inventory.hp, 30)
      assert.strictEqual(inventory.maxHp, 100)
      assert.strictEqual(inventory.canUseHealthPotion, true)
      assert.deepStrictEqual(inventory.items, [
        { id: HEALING_POTION_ID, name: 'Poção de Cura', quantity: 2, usable: true }
      ])
    })

    it('reports the potion action as unavailable when there is no potion', async () => {
      const { service, params } = createTestContext({ inventory: ['rope'] })

      const inventory = await service.find({ ...params, query: { characterId } })

      assert.strictEqual(inventory.canUseHealthPotion, false)
      assert.deepStrictEqual(inventory.items, [
        { id: 'rope', name: 'rope', quantity: 1, usable: false }
      ])
    })

    it('requires characterId', async () => {
      const { service, params } = createTestContext()

      await assert.rejects(
        service.find({ ...params, query: {} }),
        (error: any) => error instanceof BadRequest
      )
    })

    it('requires an authenticated user', async () => {
      const { service } = createTestContext()

      await assert.rejects(
        service.find({ query: { characterId } }),
        (error: any) => error instanceof NotAuthenticated
      )
    })

    it('hides characters owned by another user', async () => {
      const { service } = createTestContext()

      await assert.rejects(
        service.find({
          user: { _id: otherUserId } as any,
          query: { characterId }
        }),
        (error: any) => error instanceof NotFound
      )
    })
  })

  describe('patch (use item)', () => {
    it('heals HP, consumes the potion and returns the Game Master narrative', async () => {
      const { service, params, getStored } = createTestContext({
        hp: 30,
        inventory: [HEALING_POTION_ID, HEALING_POTION_ID]
      })

      const result = await service.patch(characterId, {}, params)

      assert.strictEqual(result.hpBefore, 30)
      assert.strictEqual(result.hp, 50)
      assert.strictEqual(result.healed, 20)
      assert.strictEqual(result.canUseHealthPotion, true)
      assert.deepStrictEqual(result.inventory, [HEALING_POTION_ID])
      assert.deepStrictEqual(result.items, [
        { id: HEALING_POTION_ID, name: 'Poção de Cura', quantity: 1, usable: true }
      ])
      assert.ok(result.narrative.includes('Poção de Cura'))
      assert.ok(result.narrative.includes('Aria'))
      assert.ok(result.narrative.includes('20'))
      assert.strictEqual(getStored().hp, 50)
      assert.deepStrictEqual(getStored().inventory, [HEALING_POTION_ID])
    })

    it('removes the last potion and disables the potion action', async () => {
      const { service, params } = createTestContext({
        hp: 10,
        inventory: [HEALING_POTION_ID]
      })

      const result = await service.patch(characterId, { item: HEALING_POTION_ID }, params)

      assert.strictEqual(result.hp, 30)
      assert.strictEqual(result.canUseHealthPotion, false)
      assert.deepStrictEqual(result.inventory, [])
      assert.deepStrictEqual(result.items, [])
    })

    it('caps healing at maxHp', async () => {
      const { service, params } = createTestContext({
        hp: 95,
        maxHp: 100
      })

      const result = await service.patch(characterId, {}, params)

      assert.strictEqual(result.hp, 100)
      assert.strictEqual(result.healed, 5)
      assert.deepStrictEqual(result.inventory, [])
    })

    it('still consumes the potion when the character is at full HP and mentions the use', async () => {
      const { service, params } = createTestContext({
        hp: 100,
        maxHp: 100
      })

      const result = await service.patch(characterId, {}, params)

      assert.strictEqual(result.hp, 100)
      assert.strictEqual(result.healed, 0)
      assert.deepStrictEqual(result.inventory, [])
      assert.ok(result.narrative.includes('Poção de Cura'))
      assert.ok(result.narrative.includes('usa'))
    })

    it('rejects using a potion when the inventory has none', async () => {
      const { service, params, getPatchCalls, getStored } = createTestContext({
        inventory: []
      })

      await assert.rejects(
        service.patch(characterId, {}, params),
        (error: any) =>
          error instanceof BadRequest &&
          error.message.includes('Poção de Cura')
      )
      assert.strictEqual(getPatchCalls(), 0)
      assert.deepStrictEqual(getStored().inventory, [])
    })

    it('rejects unsupported items without changing the character', async () => {
      const { service, params, getPatchCalls } = createTestContext()

      await assert.rejects(
        service.patch(characterId, { item: 'rope' }, params),
        (error: any) => error instanceof BadRequest
      )
      assert.strictEqual(getPatchCalls(), 0)
    })

    it('requires an authenticated user', async () => {
      const { service } = createTestContext()

      await assert.rejects(
        service.patch(characterId, {}),
        (error: any) => error instanceof NotAuthenticated
      )
    })

    it('hides characters owned by another user', async () => {
      const { service, getPatchCalls } = createTestContext()

      await assert.rejects(
        service.patch(characterId, {}, { user: { _id: otherUserId } as any }),
        (error: any) => error instanceof NotFound
      )
      assert.strictEqual(getPatchCalls(), 0)
    })
  })

  describe('useItemDataValidator', () => {
    it('accepts an empty payload and a valid item', async () => {
      assert.deepStrictEqual(await useItemDataValidator({}), {})
      assert.deepStrictEqual(
        await useItemDataValidator({ item: HEALING_POTION_ID }),
        { item: HEALING_POTION_ID }
      )
    })

    it('rejects invalid payloads', async () => {
      await assert.rejects(useItemDataValidator({ item: 123 }))
      await assert.rejects(useItemDataValidator({ item: HEALING_POTION_ID, extra: true }))
    })
  })
})
