export const HEALING_POTION_ID = 'health-potion'
export const HEALING_POTION_NAME = 'Poção de Cura'
export const HEALING_POTION_HEAL_AMOUNT = 20

export const DEFAULT_MAX_HP = 100
export const DEFAULT_INVENTORY = [HEALING_POTION_ID]

export interface ItemDefinition {
  id: string
  name: string
  usable: boolean
}

export const ITEMS: Record<string, ItemDefinition> = {
  [HEALING_POTION_ID]: {
    id: HEALING_POTION_ID,
    name: HEALING_POTION_NAME,
    usable: true
  }
}

export const getItemDefinition = (id: string): ItemDefinition => {
  return ITEMS[id] ?? { id, name: id, usable: false }
}
