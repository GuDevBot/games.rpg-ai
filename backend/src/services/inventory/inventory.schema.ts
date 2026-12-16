import { resolve } from '@feathersjs/schema'
import { Type, getValidator, querySyntax } from '@feathersjs/typebox'
import type { Static } from '@feathersjs/typebox'

import type { HookContext } from '../../declarations'
import { dataValidator, queryValidator } from '../../validators'
import type { InventoryService } from './inventory.class'

const inventoryItemSchema = Type.Object(
  {
    id: Type.String(),
    name: Type.String(),
    quantity: Type.Integer({ minimum: 1 }),
    usable: Type.Boolean()
  },
  { additionalProperties: false }
)

// Result returned when listing a character's inventory.
export const inventorySchema = Type.Object(
  {
    characterId: Type.String(),
    hp: Type.Integer({ minimum: 0 }),
    maxHp: Type.Integer({ minimum: 1 }),
    items: Type.Array(inventoryItemSchema),
    canUseHealthPotion: Type.Boolean()
  },
  { $id: 'Inventory', additionalProperties: false }
)
export type Inventory = Static<typeof inventorySchema>
export const inventoryValidator = getValidator(inventorySchema, dataValidator)
export const inventoryResolver = resolve<Inventory, HookContext<InventoryService>>({})
export const inventoryExternalResolver = resolve<Inventory, HookContext<InventoryService>>({})

// Data for using an item from the character's inventory.
export const useItemDataSchema = Type.Object(
  {
    item: Type.Optional(Type.String())
  },
  { $id: 'UseItemData', additionalProperties: false }
)
export type UseItemData = Static<typeof useItemDataSchema>
export const useItemDataValidator = getValidator(useItemDataSchema, dataValidator)
export const useItemDataResolver = resolve<UseItemData, HookContext<InventoryService>>({})

export const useItemResultSchema = Type.Intersect(
  [
    inventorySchema,
    Type.Object(
      {
        inventory: Type.Array(Type.String()),
        hpBefore: Type.Integer({ minimum: 0 }),
        healed: Type.Integer({ minimum: 0 }),
        usedItem: inventoryItemSchema,
        narrative: Type.String()
      },
      { additionalProperties: false }
    )
  ],
  { $id: 'UseItemResult' }
)
export type UseItemResult = Static<typeof useItemResultSchema>

export const inventoryQueryProperties = Type.Pick(inventorySchema, ['characterId'])
export const inventoryQuerySchema = Type.Intersect(
  [
    querySyntax(inventoryQueryProperties),
    Type.Object({}, { additionalProperties: false })
  ],
  { additionalProperties: false }
)
export type InventoryQuery = Static<typeof inventoryQuerySchema>
export const inventoryQueryValidator = getValidator(inventoryQuerySchema, queryValidator)
export const inventoryQueryResolver = resolve<InventoryQuery, HookContext<InventoryService>>({})
