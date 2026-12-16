// For more information about this file see https://dove.feathersjs.com/guides/cli/service.shared.html
import type { Params } from '@feathersjs/feathers'
import type { ClientApplication } from '../../client'
import type { InventoryService } from './inventory.class'
import type { Inventory, InventoryQuery, UseItemData, UseItemResult } from './inventory.schema'

export type { Inventory, InventoryQuery, UseItemData, UseItemResult }

export type InventoryClientService = Pick<
  InventoryService,
  (typeof inventoryMethods)[number]
>

export const inventoryPath = 'inventory'

export const inventoryMethods: Array<keyof InventoryService> = ['find', 'patch']

export const inventoryClient = (client: ClientApplication) => {
  const connection = client.get('connection')

  client.use(inventoryPath, connection.service(inventoryPath), {
    methods: inventoryMethods
  })
}

declare module '../../client' {
  interface ServiceTypes {
    [inventoryPath]: InventoryClientService
  }
}
