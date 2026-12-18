// src/services/characters/characters.ts
import { authenticate } from '@feathersjs/authentication'
import { BadRequest } from '@feathersjs/errors'

import { hooks as schemaHooks } from '@feathersjs/schema'

import {
  charactersDataValidator,
  charactersPatchValidator,
  charactersQueryValidator,
  charactersResolver,
  charactersExternalResolver,
  charactersDataResolver,
  charactersPatchResolver,
  charactersQueryResolver
} from './characters.schema'

import type { Application } from '../../declarations'
import { CharactersService, getOptions } from './characters.class'
import { charactersPath, charactersMethods } from './characters.shared'
import { createHealingPotion, normalizeInventory } from '../inventory/inventory.items'

export * from './characters.class'
export * from './characters.schema'

// This hook ensures that users can only see their own characters.
const limitToOwner = () => (context: any) => {
  if (context.params.user) {
    context.params.query = {
      ...context.params.query,
      userId: context.params.user._id
    };
  }
};

// This hook automatically sets the userId of the character to the ID of the authenticated user.
const addOwner = () => (context: any) => {
  if (context.params.user) {
    context.data.userId = context.params.user._id;
  }
};

// This hook fills the default RPG state (HP and starter inventory) for new characters.
const setCharacterDefaults = () => (context: any) => {
  const data = context.data
  const maxHp = data.maxHp ?? 100
  const hp = data.hp ?? maxHp

  if (hp > maxHp) {
    throw new BadRequest('Character hp cannot be greater than maxHp')
  }

  data.maxHp = maxHp
  data.hp = hp
  data.inventory =
    data.inventory === undefined
      ? [createHealingPotion()]
      : normalizeInventory(data.inventory)
}

// A configure function that registers the service and its hooks via `app.configure`
export const characters = (app: Application) => {
  // Register our service on the Feathers application
  app.use(charactersPath, new CharactersService(getOptions(app)), {
    // A list of all methods this service exposes externally
    methods: charactersMethods,
    // You can add additional custom events to be sent to clients here
    events: []
  })
  // Initialize hooks
  app.service(charactersPath).hooks({
    around: {
      all: [
        authenticate('jwt'),
        schemaHooks.resolveExternal(charactersExternalResolver),
        schemaHooks.resolveResult(charactersResolver)
      ]
    },
    before: {
      all: [
        schemaHooks.validateQuery(charactersQueryValidator),
        schemaHooks.resolveQuery(charactersQueryResolver)
      ],
      find: [limitToOwner()],
      get: [limitToOwner()],
      create: [
        schemaHooks.validateData(charactersDataValidator),
        schemaHooks.resolveData(charactersDataResolver),
        setCharacterDefaults(),
        addOwner()
      ],
      patch: [
        limitToOwner(),
        schemaHooks.validateData(charactersPatchValidator),
        schemaHooks.resolveData(charactersPatchResolver)
      ],
      remove: [limitToOwner()]
    },
    after: {
      all: []
    },
    error: {
      all: []
    }
  })
}

// Add this service to the service type index
declare module '../../declarations' {
  interface ServiceTypes {
    [charactersPath]: CharactersService
  }
}