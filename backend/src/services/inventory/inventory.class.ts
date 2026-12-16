import { BadRequest, NotAuthenticated, NotFound } from '@feathersjs/errors'
import type { Params } from '@feathersjs/feathers'

import type { Application } from '../../declarations'
import type { Characters } from '../characters/characters.schema'
import type { GameMasterService } from '../game-master/game-master.class'
import {
  DEFAULT_MAX_HP,
  HEALING_POTION_HEAL_AMOUNT,
  HEALING_POTION_ID,
  HEALING_POTION_NAME,
  getItemDefinition
} from './inventory.items'
import type { Inventory, InventoryQuery, UseItemData, UseItemResult } from './inventory.schema'

type InventoryParams = Params<InventoryQuery>

export class InventoryService {
  constructor(private app: Application) {}

  async find(params?: InventoryParams): Promise<Inventory> {
    const characterId = params?.query?.characterId

    if (!characterId) {
      throw new BadRequest('characterId é obrigatório para listar o inventário')
    }

    const id = String(characterId)
    const character = await this.getOwnedCharacter(id, params)
    return this.buildInventory(character, id)
  }

  async patch(id: string, data: UseItemData, params?: InventoryParams): Promise<UseItemResult> {
    const characterId = String(id)
    const itemId = data?.item ?? HEALING_POTION_ID
    const item = getItemDefinition(itemId)

    if (itemId !== HEALING_POTION_ID) {
      throw new BadRequest(`O item "${itemId}" não pode ser usado`)
    }

    const character = await this.getOwnedCharacter(characterId, params)
    const inventory = this.getInventory(character)
    const potionIndex = inventory.indexOf(HEALING_POTION_ID)

    if (potionIndex === -1) {
      throw new BadRequest('Você não possui uma Poção de Cura no inventário')
    }

    const current = this.buildInventory(character, characterId)
    const hpBefore = current.hp
    const hpAfter = Math.min(current.maxHp, hpBefore + HEALING_POTION_HEAL_AMOUNT)
    const healed = hpAfter - hpBefore
    const nextInventory = [
      ...inventory.slice(0, potionIndex),
      ...inventory.slice(potionIndex + 1)
    ]

    const characters = this.app.service('characters')
    const updated = (await characters.patch(
      characterId,
      { hp: hpAfter, inventory: nextInventory },
      params as any
    )) as Characters

    const updatedView = this.buildInventory(updated, characterId)
    const gameMaster = this.app.service('game-master') as unknown as GameMasterService
    const narrative = gameMaster.narrateItemUse({
      characterName: character.name,
      itemName: HEALING_POTION_NAME,
      healed,
      hp: updatedView.hp,
      maxHp: updatedView.maxHp
    })

    return {
      ...updatedView,
      inventory: nextInventory,
      hpBefore,
      healed,
      usedItem: {
        id: item.id,
        name: item.name,
        quantity: 1,
        usable: item.usable
      },
      narrative
    }
  }

  private async getOwnedCharacter(id: string, params?: InventoryParams): Promise<Characters> {
    const userId = params?.user?._id

    if (!userId) {
      throw new NotAuthenticated('Autenticação necessária')
    }

    const characters = this.app.service('characters')
    const result: any = await characters.find({
      ...params,
      paginate: false,
      query: {
        _id: id,
        userId
      }
    } as any)
    const character = Array.isArray(result) ? result[0] : result?.data?.[0]

    if (!character) {
      throw new NotFound(`Personagem "${id}" não encontrado`)
    }

    return character as Characters
  }

  private getInventory(character: Characters): string[] {
    return Array.isArray(character.inventory) ? character.inventory : []
  }

  private buildInventory(character: Characters, fallbackId: string): Inventory {
    const maxHp = character.maxHp ?? DEFAULT_MAX_HP
    const hp = Math.min(Math.max(character.hp ?? maxHp, 0), maxHp)
    const inventory = this.getInventory(character)
    const counts = new Map<string, number>()

    for (const itemId of inventory) {
      counts.set(itemId, (counts.get(itemId) ?? 0) + 1)
    }

    return {
      characterId: character._id ? String(character._id) : fallbackId,
      hp,
      maxHp,
      items: Array.from(counts.entries()).map(([itemId, quantity]) => {
        const definition = getItemDefinition(itemId)
        return {
          id: definition.id,
          name: definition.name,
          quantity,
          usable: definition.usable
        }
      }),
      canUseHealthPotion: counts.has(HEALING_POTION_ID)
    }
  }
}
