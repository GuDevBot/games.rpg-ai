// For more information about this file see https://dove.feathersjs.com/guides/cli/service.html
import { authenticate } from '@feathersjs/authentication'
import { hooks as schemaHooks } from '@feathersjs/schema'

import {
  inventoryDataValidator,
  inventoryDataResolver,
  inventoryQueryValidator,
  inventoryQueryResolver
} from './inventory.schema'

import type { Application } from '../../declarations'
import { InventoryService } from './inventory.class'
import { inventoryPath, inventoryMethods } from './inventory.shared'

export * from './inventory.class'
export * from './inventory.schema'
export * from './inventory.items'

export const inventory = (app: Application) => {
  app.use(inventoryPath, new InventoryService(app), {
    methods: inventoryMethods,
    events: []
  })

  app.service(inventoryPath).hooks({
    around: {
      all: [authenticate('jwt')]
    },
    before: {
      all: [
        schemaHooks.validateQuery(inventoryQueryValidator),
        schemaHooks.resolveQuery(inventoryQueryResolver)
      ],
      find: [],
      get: [],
      create: [
        schemaHooks.validateData(inventoryDataValidator),
        schemaHooks.resolveData(inventoryDataResolver)
      ]
    },
    after: {
      all: []
    },
    error: {
      all: []
    }
  })
}

declare module '../../declarations' {
  interface ServiceTypes {
    [inventoryPath]: InventoryService
  }
}
