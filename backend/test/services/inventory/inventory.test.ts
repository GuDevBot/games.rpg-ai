import assert from 'assert'
import { app } from '../../../src/app'
import { InventoryService } from '../../../src/services/inventory/inventory.class'
import {
  HEALING_POTION_ID,
  HEALING_POTION_NAME,
  consumeHealingPotion,
  createHealingPotion,
  getHealingPotionCount,
  normalizeInventoryItem
} from '../../../src/services/inventory/inventory.items'

const owner = { _id: 'user-1' }

const createFakeApp = (character: any, patches: any[] = []) => {
  const service = {
    get: async (id: string) => {
      if (String(character._id) !== String(id)) return null
      return character
    },
    patch: async (_id: string, data: any) => {
      patches.push(data)
      Object.assign(character, data)
      return { ...character }
    }
  }

  return { service: () => service } as any
}

describe('inventory service', () => {
  it('registered the service', () => {
    const service = app.service('inventory')

    assert.ok(service, 'Registered the service')
  })

  describe('inventory items helpers', () => {
    it('creates and normalizes a healing potion', () => {
      assert.deepStrictEqual(normalizeInventoryItem({ name: 'Poção de Cura', quantity: 2 }), {
        id: HEALING_POTION_ID,
        name: HEALING_POTION_NAME,
        type: 'healing',
        description: 'Restaura até 30 pontos de vida.',
        quantity: 2
      })
    })

    it('removes a potion when its quantity reaches zero', () => {
      const inventory = [createHealingPotion(1), { id: 'torch', name: 'Tocha', quantity: 1 }]
      const result = consumeHealingPotion(inventory)

      assert.strictEqual(result.consumed, true)
      assert.deepStrictEqual(result.inventory, [{ id: 'torch', name: 'Tocha', quantity: 1 }])
      assert.strictEqual(getHealingPotionCount(result.inventory), 0)
    })

    it('keeps a potion entry when more than one remains', () => {
      const result = consumeHealingPotion([createHealingPotion(2)])

      assert.strictEqual(result.consumed, true)
      assert.strictEqual(result.inventory.length, 1)
      assert.strictEqual(result.inventory[0].quantity, 1)
      assert.strictEqual(getHealingPotionCount(result.inventory), 1)
    })
  })

  describe('listing inventory', () => {
    it('lists items, hp and whether the potion can be used', async () => {
      const character = {
        _id: 'char-1',
        name: 'Aria',
        class: 'Mage',
        hp: 40,
        maxHp: 100,
        inventory: [createHealingPotion(1)],
        userId: owner._id
      }
      const service = new InventoryService(createFakeApp(character))

      const state = await service.find({ query: { characterId: 'char-1' }, user: owner } as any)

      assert.strictEqual(state.hp, 40)
      assert.strictEqual(state.maxHp, 100)
      assert.strictEqual(state.items.length, 1)
      assert.strictEqual(state.canUsePotion, true)
      assert.strictEqual(state.potionCount, 1)
    })

    it('reports canUsePotion disabled when there is no potion', async () => {
      const character = {
        _id: 'char-1',
        name: 'Aria',
        class: 'Mage',
        hp: 40,
        maxHp: 100,
        inventory: [],
        userId: owner._id
      }
      const service = new InventoryService(createFakeApp(character))

      const state = await service.get('char-1', { user: owner } as any)

      assert.strictEqual(state.canUsePotion, false)
      assert.strictEqual(state.potionCount, 0)
    })

    it('requires a characterId to list', async () => {
      const service = new InventoryService(createFakeApp({ _id: 'char-1', userId: owner._id }))

      await assert.rejects(
        service.find({ query: {}, user: owner } as any),
        (error: any) => error.code === 400
      )
    })

    it('rejects listing another user inventory', async () => {
      const character = {
        _id: 'char-1',
        inventory: [createHealingPotion(1)],
        userId: 'someone-else'
      }
      const service = new InventoryService(createFakeApp(character))

      await assert.rejects(
        service.get('char-1', { user: owner } as any),
        (error: any) => error.code === 403
      )
    })
  })

  describe('using a healing potion', () => {
    it('heals hp, consumes the potion and returns game master narrative', async () => {
      const character = {
        _id: 'char-1',
        name: 'Aria',
        class: 'Mage',
        hp: 40,
        maxHp: 100,
        inventory: [createHealingPotion(1)],
        userId: owner._id
      }
      const patches: any[] = []
      const service = new InventoryService(createFakeApp(character, patches))

      const result = await service.create(
        { characterId: 'char-1', item: HEALING_POTION_ID },
        { user: owner } as any
      )

      assert.strictEqual(result.healed, 30)
      assert.strictEqual(result.hp, 70)
      assert.strictEqual(result.maxHp, 100)
      assert.strictEqual(result.canUsePotion, false)
      assert.strictEqual(result.inventory.length, 0)
      assert.strictEqual(patches.length, 1)
      assert.strictEqual(character.hp, 70)
      assert.match(result.response, /Mestre/)
      assert.match(result.response, /Poção de Cura/)
      assert.match(result.response, /HP/)
    })

    it('caps healing at maxHp and only consumes one potion', async () => {
      const character = {
        _id: 'char-1',
        hp: 90,
        maxHp: 100,
        inventory: [createHealingPotion(2)],
        userId: owner._id
      }
      const service = new InventoryService(createFakeApp(character))

      const result = await service.create({ characterId: 'char-1' }, { user: owner } as any)

      assert.strictEqual(result.healed, 10)
      assert.strictEqual(result.hp, 100)
      assert.strictEqual(result.potionCount, 1)
      assert.strictEqual(result.canUsePotion, true)
      assert.strictEqual(result.inventory[0].quantity, 1)
    })

    it('rejects using a potion when inventory has none', async () => {
      const character = {
        _id: 'char-1',
        hp: 40,
        maxHp: 100,
        inventory: [],
        userId: owner._id
      }
      const patches: any[] = []
      const service = new InventoryService(createFakeApp(character, patches))

      await assert.rejects(
        service.create({ characterId: 'char-1' }, { user: owner } as any),
        (error: any) => error.code === 400 && /No healing potion/.test(error.message)
      )
      assert.strictEqual(patches.length, 0)
    })

    it('rejects unsupported items and actions', async () => {
      const character = {
        _id: 'char-1',
        hp: 40,
        maxHp: 100,
        inventory: [createHealingPotion(1)],
        userId: owner._id
      }
      const service = new InventoryService(createFakeApp(character))

      await assert.rejects(
        service.create({ characterId: 'char-1', item: 'sword' }, { user: owner } as any),
        (error: any) => error.code === 400
      )
      await assert.rejects(
        service.create({ characterId: 'char-1', action: 'drop' }, { user: owner } as any),
        (error: any) => error.code === 400
      )
    })

    it('rejects using a potion from another user character', async () => {
      const character = {
        _id: 'char-1',
        hp: 40,
        maxHp: 100,
        inventory: [createHealingPotion(1)],
        userId: 'someone-else'
      }
      const service = new InventoryService(createFakeApp(character))

      await assert.rejects(
        service.create({ characterId: 'char-1' }, { user: owner } as any),
        (error: any) => error.code === 403
      )
    })
  })
})
