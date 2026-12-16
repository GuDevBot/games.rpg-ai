// For more information about this file see https://dove.feathersjs.com/guides/cli/service.test.html
import assert from 'assert'
import { app } from '../../../src/app'
import { GameMasterService } from '../../../src/services/game-master/game-master.class'

describe('game-master service', () => {
  it('registered the service', () => {
    const service = app.service('game-master')

    assert.ok(service, 'Registered the service')
  })

  describe('narrateItemUse', () => {
    it('mentions the item use and healed HP', () => {
      const narrative = new GameMasterService().narrateItemUse({
        characterName: 'Aria',
        itemName: 'Poção de Cura',
        healed: 20,
        hp: 50,
        maxHp: 100
      })

      assert.ok(narrative.includes('Aria'))
      assert.ok(narrative.includes('Poção de Cura'))
      assert.ok(narrative.includes('20'))
      assert.ok(narrative.includes('50/100'))
    })

    it('mentions the item use even when HP was already full', () => {
      const narrative = new GameMasterService().narrateItemUse({
        characterName: 'Aria',
        itemName: 'Poção de Cura',
        healed: 0,
        hp: 100,
        maxHp: 100
      })

      assert.ok(narrative.includes('Poção de Cura'))
      assert.ok(narrative.includes('100/100'))
    })
  })
})
