import type { Params } from '@feathersjs/feathers'
import { buildGameMasterPrompt } from './game-master.prompt'
import type { GameMasterData } from './game-master.schema'

interface GameMasterResponse {
  response: string
}

export class GameMasterService {
  async create(data: GameMasterData, params?: Params): Promise<GameMasterResponse> {
    const playerAction = data.action

    console.log(`Player action received: ${playerAction}`)
    const aiResponse = buildGameMasterPrompt({
      playerAction,
      characterSheet: data.characterSheet,
      campaignSummary: data.campaignSummary,
      narrativeTone: data.narrativeTone
    })

    return {
      response: aiResponse
    }
  }
}
