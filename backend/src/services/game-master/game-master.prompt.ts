import { readFileSync } from 'fs'
import { resolve } from 'path'

export interface GameMasterPromptVariables {
  playerAction: string
  characterSheet?: string
  campaignSummary?: string
  narrativeTone?: string
}

export const gameMasterPromptPath = resolve(__dirname, '../../../prompts/game-master.md')

export const loadGameMasterPrompt = (promptPath = gameMasterPromptPath): string => {
  return readFileSync(promptPath, 'utf8')
}

export const renderGameMasterPrompt = (template: string, variables: GameMasterPromptVariables): string => {
  const values: Record<string, string | undefined> = {
    playerAction: variables.playerAction,
    characterSheet: variables.characterSheet,
    campaignSummary: variables.campaignSummary,
    narrativeTone: variables.narrativeTone
  }

  const rendered = template.replace(
    /\{\{#if (\w+)\}\}([\s\S]*?)\{\{\/if\}\}/g,
    (_match, key: string, body: string) => {
      const value = values[key]

      if (value === undefined || value.trim() === '') {
        return ''
      }

      return body
    }
  )

  const withValues = rendered.replace(/\{\{(\w+)\}\}/g, (_match, key: string) => {
    const value = values[key]

    if (value === undefined) {
      throw new Error(`Prompt variable "${key}" is required`)
    }

    return value
  })

  if (withValues.includes('{{')) {
    throw new Error('Malformed prompt template: unresolved expression')
  }

  return withValues.replace(/\n{3,}/g, '\n\n').trim()
}

export const buildGameMasterPrompt = (
  variables: GameMasterPromptVariables,
  promptPath = gameMasterPromptPath
): string => {
  return renderGameMasterPrompt(loadGameMasterPrompt(promptPath), variables)
}
