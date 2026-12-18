import { resolve } from '@feathersjs/schema'
import { Type, getValidator } from '@feathersjs/typebox'
import type { Static } from '@feathersjs/typebox'

import type { HookContext } from '../../declarations'
import { dataValidator, queryValidator } from '../../validators'
import type { InventoryService } from './inventory.class'

export const inventoryQuerySchema = Type.Object(
  {
    characterId: Type.Optional(Type.String())
  },
  { $id: 'InventoryQuery', additionalProperties: false }
)
export type InventoryQuery = Static<typeof inventoryQuerySchema>
export const inventoryQueryValidator = getValidator(inventoryQuerySchema, queryValidator)
export const inventoryQueryResolver = resolve<InventoryQuery, HookContext<InventoryService>>({})

export const inventoryDataSchema = Type.Object(
  {
    characterId: Type.String({ minLength: 1 }),
    item: Type.Optional(Type.String()),
    itemId: Type.Optional(Type.String()),
    action: Type.Optional(Type.String())
  },
  { $id: 'InventoryData', additionalProperties: false }
)
export type InventoryData = Static<typeof inventoryDataSchema>
export const inventoryDataValidator = getValidator(inventoryDataSchema, dataValidator)
export const inventoryDataResolver = resolve<InventoryData, HookContext<InventoryService>>({})
