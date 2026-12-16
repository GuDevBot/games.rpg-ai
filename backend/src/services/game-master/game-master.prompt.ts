import { readFileSync } from 'fs'
import { resolve } from 'path'

export interface GameMasterPromptVariables {
  action: string
  characterSheet?: string
  campaignSummary?: string
  narrativeTone?: string
}

const defaultPromptPath = resolve(__dirname, '../../../skills/game-master.md')

export const getGameMasterPromptPath = (): string =>
  process.env.GAME_MASTER_PROMPT_PATH || defaultPromptPath

export const loadGameMasterPrompt = (promptPath = getGameMasterPromptPath()): string => {
  try {
    return readFileSync(promptPath, 'utf8')
  } catch (error) {
    const detail = error instanceof Error ? `: ${error.message}` : ''
    throw new Error(`Unable to load Game Master prompt from ${promptPath}${detail}`)
  }
}

const normalizeVariables = (
  variables: GameMasterPromptVariables
): Record<string, string> => ({
  action: variables.action ?? '',
  playerAction: variables.action ?? '',
  characterSheet: variables.characterSheet ?? '',
  ficha: variables.characterSheet ?? '',
  campaignSummary: variables.campaignSummary ?? '',
  resumoCampanha: variables.campaignSummary ?? '',
  narrativeTone: variables.narrativeTone ?? '',
  tomNarrativa: variables.narrativeTone ?? ''
})

export const renderGameMasterPrompt = (
  template: string,
  variables: GameMasterPromptVariables
): string => {
  const values = normalizeVariables(variables)

  const withConditionals = template.replace(
    /{{#if\s+([\w]+)\s*}}([\s\S]*?){{\/if}}/g,
    (_match, name: string, content: string) => (values[name]?.trim() ? content : '')
  )

  const rendered = withConditionals.replace(
    /{{\s*([\w]+)\s*}}/g,
    (match, name: string) => (name in values ? values[name] : match)
  )

  return rendered.trim()
}
