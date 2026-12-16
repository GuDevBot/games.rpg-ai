# backend

> 

## About

This project uses [Feathers](http://feathersjs.com). An open source framework for building APIs and real-time applications.

## Getting Started

1. Make sure you have [NodeJS](https://nodejs.org/) and [npm](https://www.npmjs.com/) installed.
2. Install your dependencies

    ```
    cd path/to/backend
    npm install
    ```

3. Start your app

    ```
    npm run compile # Compile TypeScript source
    npm start
    ```

## Inventory

Authenticated characters have `hp`, `maxHp` and `inventory`. New characters
start with full HP (100) and one `health-potion` (Poção de Cura), which restores
20 HP up to `maxHp`.

* `GET /inventory?characterId=<id>` lists the character's items, HP and the
  `canUseHealthPotion` flag (use it to enable/disable the potion button).
* `PATCH /inventory/<characterId>` with `{ "item": "health-potion" }` (or `{}`)
  consumes one potion, restores HP and returns the updated inventory plus the
  Game Master's `narrative` mentioning the item use.
* Using a potion when the character has none returns `400 Bad Request`.

## Testing

Run `npm test` and all your tests in the `test/` directory will be run.

## Scaffolding

This app comes with a powerful command line interface for Feathers. Here are a few things it can do:

```
$ npx feathers help                           # Show all commands
$ npx feathers generate service               # Generate a new Service
```

## Help

For more information on all the things you can do with Feathers visit [docs.feathersjs.com](http://docs.feathersjs.com).
