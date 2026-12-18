import assert from 'assert'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'
import { GameMasterService } from '../../../src/services/game-master/game-master.class'
import {
  buildGameMasterPrompt,
  gameMasterPromptPath,
  loadGameMasterPrompt,
  renderGameMasterPrompt
} from '../../../src/services/game-master/game-master.prompt'

describe('game-master prompt', () => {
  it('ships a versioned template with all supported variables', () => {
    const template = loadGameMasterPrompt()

    assert.ok(template.includes('{{playerAction}}'))
    assert.ok(template.includes('{{characterSheet}}'))
    assert.ok(template.includes('{{campaignSummary}}'))
    assert.ok(template.includes('{{narrativeTone}}'))
  })

  it('renders the exact previous response when only playerAction is provided', () => {
    const prompt = buildGameMasterPrompt({ playerAction: 'I open the door' })

    assert.strictEqual(
      prompt,
      'The Game Master ponders your action: "I open the door". What\'s your next move?'
    )
  })

  it('includes character sheet, campaign summary and narrative tone when provided', () => {
    const prompt = buildGameMasterPrompt({
      playerAction: 'I open the door',
      characterSheet: 'Name: Lyra\nClass: Rogue',
      campaignSummary: 'The party is in an abandoned tower.',
      narrativeTone: 'dark and suspenseful'
    })

    assert.ok(prompt.includes('Character sheet:\nName: Lyra\nClass: Rogue'))
    assert.ok(prompt.includes('Campaign summary:\nThe party is in an abandoned tower.'))
    assert.ok(prompt.includes('Narrative tone: dark and suspenseful'))
    assert.ok(
      prompt.endsWith('The Game Master ponders your action: "I open the door". What\'s your next move?')
    )
  })

  it('ignores blank optional variables', () => {
    const prompt = buildGameMasterPrompt({
      playerAction: 'I wait',
      characterSheet: '   ',
      campaignSummary: '',
      narrativeTone: '\n'
    })

    assert.strictEqual(prompt, 'The Game Master ponders your action: "I wait". What\'s your next move?')
  })

  it('reloads the template from disk after it is edited', () => {
    const dir = mkdtempSync(join(tmpdir(), 'rpg-ai-prompt-'))
    const promptPath = join(dir, 'game-master.md')

    try {
      writeFileSync(promptPath, 'Original: {{playerAction}}')
      assert.strictEqual(buildGameMasterPrompt({ playerAction: 'attack' }, promptPath), 'Original: attack')

      writeFileSync(promptPath, 'Updated: {{playerAction}}')
      assert.strictEqual(buildGameMasterPrompt({ playerAction: 'attack' }, promptPath), 'Updated: attack')
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })

  it('rejects the prompt path when the template file does not exist', () => {
    assert.throws(() => buildGameMasterPrompt({ playerAction: 'attack' }, '/path/that/does/not/exist.md'))
  })

  it('fails on missing required variables', () => {
    assert.throws(
      () =>
        renderGameMasterPrompt('Action: {{playerAction}}', {
          playerAction: undefined as unknown as string
        }),
      /Prompt variable "playerAction" is required/
    )
  })

  it('fails on unknown variables and malformed expressions', () => {
    assert.throws(
      () =>
        renderGameMasterPrompt('Action: {{unknown}}', {
          playerAction: 'attack'
        }),
      /Prompt variable "unknown" is required/
    )

    assert.throws(
      () =>
        renderGameMasterPrompt('{{#if characterSheet}}Sheet: {{characterSheet}}', {
          playerAction: 'attack',
          characterSheet: 'Lyra'
        }),
      /Malformed prompt template/
    )
  })

  it('keeps the Game Master service response unchanged for action-only requests', async () => {
    const service = new GameMasterService()
    const result = await service.create({ action: 'look around' })

    assert.deepStrictEqual(result, {
      response: 'The Game Master ponders your action: "look around". What\'s your next move?'
    })
  })

  it('uses optional context fields in the service response', async () => {
    const service = new GameMasterService()
    const result = await service.create({
      action: 'look around',
      characterSheet: 'Name: Lyra',
      campaignSummary: 'A storm approaches.',
      narrativeTone: 'ominous'
    })

    assert.ok(result.response.includes('Character sheet:\nName: Lyra'))
    assert.ok(result.response.includes('Campaign summary:\nA storm approaches.'))
    assert.ok(result.response.includes('Narrative tone: ominous'))
  })

  it('resolves the template outside the compiled source tree', () => {
    const template = readFileSync(gameMasterPromptPath, 'utf8')

    assert.ok(template.length > 0)
  })
})
