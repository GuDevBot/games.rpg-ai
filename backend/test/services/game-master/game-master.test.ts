// For more information about this file see https://dove.feathersjs.com/guides/cli/service.test.html
import assert from 'assert'
import { mkdtempSync, rmSync, writeFileSync } from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'
import { app } from '../../../src/app'
import { GameMasterService } from '../../../src/services/game-master/game-master.class'
import {
  loadGameMasterPrompt,
  renderGameMasterPrompt
} from '../../../src/services/game-master/game-master.prompt'
import { gameMasterDataValidator } from '../../../src/services/game-master/game-master.schema'

describe('game-master service', () => {
  it('registered the service', () => {
    const service = app.service('game-master')

    assert.ok(service, 'Registered the service')
  })

  describe('game master prompt', () => {
    const service = new GameMasterService()

    it('keeps the previous response behavior with the default prompt', async () => {
      const result = await service.create({ action: 'I open the door' })

      assert.deepStrictEqual(result, {
        response: 'The Game Master ponders your action: "I open the door". What\'s your next move?'
      })
    })

    it('renders character sheet, campaign summary and narrative tone variables', async () => {
      const template = loadGameMasterPrompt()
      const prompt = renderGameMasterPrompt(template, {
        action: 'I inspect the rune',
        characterSheet: 'Aria, Mage level 3',
        campaignSummary: 'The party is in the ancient tower.',
        narrativeTone: 'Mysterious and tense'
      })

      assert.ok(prompt.includes('Aria, Mage level 3'))
      assert.ok(prompt.includes('The party is in the ancient tower.'))
      assert.ok(prompt.includes('Mysterious and tense'))
      assert.ok(prompt.includes('I inspect the rune'))
    })

    it('supports Portuguese variable aliases', () => {
      const prompt = renderGameMasterPrompt(
        '{{ficha}}|{{resumoCampanha}}|{{tomNarrativa}}|{{playerAction}}',
        {
          action: 'Atacar',
          characterSheet: 'Guerreiro',
          campaignSummary: 'Floresta',
          narrativeTone: 'Épico'
        }
      )

      assert.strictEqual(prompt, 'Guerreiro|Floresta|Épico|Atacar')
    })

    it('loads an edited prompt from disk without recompiling', async () => {
      const directory = mkdtempSync(join(tmpdir(), 'rpg-ai-prompt-'))
      const promptPath = join(directory, 'game-master.md')
      const previousPath = process.env.GAME_MASTER_PROMPT_PATH

      try {
        writeFileSync(promptPath, 'Custom response for "{{action}}".')
        process.env.GAME_MASTER_PROMPT_PATH = promptPath

        const result = await service.create({ action: 'Run' })

        assert.deepStrictEqual(result, { response: 'Custom response for "Run".' })
      } finally {
        if (previousPath === undefined) {
          delete process.env.GAME_MASTER_PROMPT_PATH
        } else {
          process.env.GAME_MASTER_PROMPT_PATH = previousPath
        }
        rmSync(directory, { recursive: true, force: true })
      }
    })

    it('fails clearly when the prompt file is missing', async () => {
      const promptPath = join(tmpdir(), 'missing-rpg-ai-game-master-prompt.md')
      const previousPath = process.env.GAME_MASTER_PROMPT_PATH

      try {
        process.env.GAME_MASTER_PROMPT_PATH = promptPath

        await assert.rejects(
          service.create({ action: 'Wait' }),
          /Unable to load Game Master prompt/
        )
      } finally {
        if (previousPath === undefined) {
          delete process.env.GAME_MASTER_PROMPT_PATH
        } else {
          process.env.GAME_MASTER_PROMPT_PATH = previousPath
        }
      }
    })
  })

  describe('gameMasterDataValidator', () => {
    it('accepts optional prompt variables', async () => {
      const data = await gameMasterDataValidator({
        action: 'Look around',
        characterSheet: 'Aria, Mage',
        campaignSummary: 'Tower',
        narrativeTone: 'Dark'
      })

      assert.deepStrictEqual(data, {
        action: 'Look around',
        characterSheet: 'Aria, Mage',
        campaignSummary: 'Tower',
        narrativeTone: 'Dark'
      })
    })

    it('rejects data without an action', async () => {
      await assert.rejects(
        gameMasterDataValidator({ characterSheet: 'Aria, Mage' })
      )
    })
  })
})
