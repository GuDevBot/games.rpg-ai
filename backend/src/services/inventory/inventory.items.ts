import { BadRequest } from '@feathersjs/errors'
import type { InventoryItem } from '../characters/characters.schema'

export const HEALING_POTION_ID = 'healing-potion'
export const HEALING_POTION_NAME = 'Poção de Cura'
export const HEALING_POTION_HEAL = 30
export const HEALING_POTION_DESCRIPTION = `Restaura até ${HEALING_POTION_HEAL} pontos de vida.`

const normalizeKey = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

const isHealingPotionKey = (value?: string) => {
  if (!value) return false
  const key = normalizeKey(value)
  return (
    key === 'healing-potion' ||
    key === 'potion' ||
    key === 'pocao' ||
    key === 'pocao-de-cura' ||
    key === 'healing' ||
    key === 'healing-potion-30' ||
    key === 'pocao-de-vida' ||
    (key.includes('healing') && key.includes('potion')) ||
    (key.includes('pocao') && key.includes('cura')) ||
    (key.includes('potion') && key.includes('heal'))
  )
}

export const isHealingPotionItem = (item: InventoryItem) =>
  isHealingPotionKey(item.id) || isHealingPotionKey(item.name) || isHealingPotionKey(item.type)

export const isHealingPotionRequest = (value?: string) => isHealingPotionKey(value)

export const createHealingPotion = (quantity = 1): InventoryItem => ({
  id: HEALING_POTION_ID,
  name: HEALING_POTION_NAME,
  type: 'healing',
  description: HEALING_POTION_DESCRIPTION,
  quantity
})

export const normalizeInventoryItem = (item: InventoryItem): InventoryItem => {
  const quantity = item.quantity ?? 1
  if (!Number.isInteger(quantity) || quantity < 1) {
    throw new BadRequest('Inventory item quantity must be a positive integer')
  }

  if (isHealingPotionItem(item)) {
    return {
      id: HEALING_POTION_ID,
      name: HEALING_POTION_NAME,
      type: 'healing',
      description: item.description ?? HEALING_POTION_DESCRIPTION,
      quantity
    }
  }

  const id = item.id ?? normalizeKey(item.name)
  if (!id) {
    throw new BadRequest('Inventory item must have an id or a name')
  }

  return {
    ...item,
    id,
    quantity
  }
}

export const normalizeInventory = (inventory: InventoryItem[]) =>
  inventory.map(item => normalizeInventoryItem(item))

export const getHealingPotionCount = (inventory: InventoryItem[] = []) =>
  inventory.reduce((total, item) => {
    if (!isHealingPotionItem(item)) return total
    return total + (item.quantity ?? 1)
  }, 0)

export const hasHealingPotion = (inventory: InventoryItem[] = []) =>
  getHealingPotionCount(inventory) > 0

export const consumeHealingPotion = (inventory: InventoryItem[] = []) => {
  let consumed = false
  const remaining: InventoryItem[] = []

  for (const item of inventory) {
    if (!consumed && isHealingPotionItem(item)) {
      consumed = true
      const quantity = (item.quantity ?? 1) - 1
      if (quantity > 0) {
        remaining.push({ ...normalizeInventoryItem(item), quantity })
      }
      continue
    }

    remaining.push(item)
  }

  return { inventory: remaining, consumed }
}
