import type { Params } from '@feathersjs/feathers'
import type { ClientApplication } from '../../client'
import type { InventoryService, InventoryParams } from './inventory.class'

export type { InventoryState, UseInventoryItemResult } from './inventory.class'
export type { InventoryData, InventoryQuery } from './inventory.schema'

export type InventoryClientService = Pick<InventoryService, (typeof inventoryMethods)[number]>

export const inventoryPath = 'inventory'

export const inventoryMethods: Array<keyof InventoryService> = ['find', 'get', 'create']

export const inventoryClient = (client: ClientApplication) => {
  const connection = client.get('connection')

  client.use(inventoryPath, connection.service(inventoryPath), {
    methods: inventoryMethods
  })
}

export type { InventoryParams }

declare module '../../client' {
  interface ServiceTypes {
    [inventoryPath]: InventoryClientService
  }
}
