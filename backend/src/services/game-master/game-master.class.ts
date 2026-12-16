import type { Params } from '@feathersjs/feathers';
import type { GameMasterData } from './game-master.schema';
import { loadGameMasterPrompt, renderGameMasterPrompt } from './game-master.prompt';

interface GameMasterResponse {
  response: string;
}

export class GameMasterService {
  async create(data: GameMasterData, params?: Params): Promise<GameMasterResponse> {
    const playerAction = data.action;

    console.log(`Player action received: ${playerAction}`);
    const aiResponse = renderGameMasterPrompt(loadGameMasterPrompt(), {
      action: playerAction,
      characterSheet: data.characterSheet,
      campaignSummary: data.campaignSummary,
      narrativeTone: data.narrativeTone
    });

    return {
      response: aiResponse
    };
  }
}