import type { Params } from '@feathersjs/feathers'
import { BadRequest, Forbidden, NotFound } from '@feathersjs/errors'

import type { Application } from '../../declarations'
import type { Characters, InventoryItem } from '../characters/characters.schema'
import type { InventoryData, InventoryQuery } from './inventory.schema'
import {
  HEALING_POTION_HEAL,
  HEALING_POTION_ID,
  HEALING_POTION_NAME,
  consumeHealingPotion,
  createHealingPotion,
  getHealingPotionCount,
  hasHealingPotion,
  isHealingPotionRequest
} from './inventory.items'

export interface InventoryState {
  characterId: string
  hp: number
  maxHp: number
  items: InventoryItem[]
  inventory: InventoryItem[]
  canUsePotion: boolean
  potionCount: number
}

export interface UseInventoryItemResult extends InventoryState {
  character: Characters
  item: InventoryItem
  healed: number
  response: string
}

export interface InventoryParams extends Params<InventoryQuery> {}

const USE_ACTIONS = ['use', 'use-item', 'use-potion', 'use_item', 'use_potion']

const normalizeAction = (action: string) =>
  action
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')

export class InventoryService {
  constructor(private readonly app: Application) {}

  async find(params?: InventoryParams): Promise<InventoryState> {
    const characterId = params?.query?.characterId
    if (!characterId) {
      throw new BadRequest('characterId is required to list the inventory')
    }

    const character = await this.getOwnedCharacter(characterId, params)
    return this.toInventoryState(character)
  }

  async get(id: string, params?: InventoryParams): Promise<InventoryState> {
    const character = await this.getOwnedCharacter(id, params)
    return this.toInventoryState(character)
  }

  async create(data: InventoryData, params?: InventoryParams): Promise<UseInventoryItemResult> {
    if (data.action && !USE_ACTIONS.includes(normalizeAction(data.action))) {
      throw new BadRequest(`Unsupported inventory action: ${data.action}`)
    }

    const requestedItem = data.itemId ?? data.item ?? HEALING_POTION_ID
    if (!isHealingPotionRequest(requestedItem)) {
      throw new BadRequest(`Item "${requestedItem}" is not usable`)
    }

    const character = await this.getOwnedCharacter(data.characterId, params)
    const inventory = character.inventory ?? []
    const potionCount = getHealingPotionCount(inventory)

    if (potionCount === 0) {
      throw new BadRequest('No healing potion available in inventory')
    }

    const maxHp = character.maxHp ?? 100
    const currentHp = character.hp ?? maxHp
    const healed = Math.max(0, Math.min(HEALING_POTION_HEAL, maxHp - currentHp))
    const newHp = currentHp + healed
    const { inventory: remainingInventory } = consumeHealingPotion(inventory)

    const updatedCharacter = await this.app.service('characters').patch(
      String(character._id),
      { hp: newHp, inventory: remainingInventory },
      params
    )

    const finalCharacter = updatedCharacter ?? { ...character, hp: newHp, inventory: remainingInventory }
    const state = this.toInventoryState(finalCharacter)
    const usedItem = createHealingPotion(1)
    const response =
      `O Mestre narra: você usou ${HEALING_POTION_NAME} e recuperou ${healed} pontos de vida. ` +
      `Seu HP agora é ${state.hp}/${state.maxHp} e a poção foi consumida do inventário.`

    return {
      ...state,
      character: finalCharacter,
      item: usedItem,
      healed,
      response
    }
  }

  private async getOwnedCharacter(characterId: string, params?: Params): Promise<Characters> {
    let character: Characters

    try {
      character = await this.app.service('characters').get(characterId, params)
    } catch (error: any) {
      if (error?.code === 404) {
        throw new NotFound(`Character ${characterId} not found`)
      }
      throw error
    }

    if (!character) {
      throw new NotFound(`Character ${characterId} not found`)
    }

    const userId = params?.user?._id
    if (userId && String(character.userId) !== String(userId)) {
      throw new Forbidden('You can only access your own inventory')
    }

    return character
  }

  private toInventoryState(character: Characters): InventoryState {
    const maxHp = character.maxHp ?? 100
    const hp = character.hp ?? maxHp
    const inventory = character.inventory ?? []
    const potionCount = getHealingPotionCount(inventory)

    return {
      characterId: String(character._id),
      hp,
      maxHp,
      items: inventory,
      inventory,
      canUsePotion: hasHealingPotion(inventory),
      potionCount
    }
  }
}
