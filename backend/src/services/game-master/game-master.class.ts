import type { Params } from '@feathersjs/feathers';
import type { GameMasterData } from './game-master.schema';

interface GameMasterResponse {
  response: string;
}

export interface ItemUseNarrative {
  characterName: string;
  itemName: string;
  healed: number;
  hp: number;
  maxHp: number;
}

export class GameMasterService {
  async create(data: GameMasterData, params?: Params): Promise<GameMasterResponse> {
    const playerAction = data.action;

    console.log(`Player action received: ${playerAction}`);
    const aiResponse = `The Game Master ponders your action: "${playerAction}". What's your next move?`;

    return {
      response: aiResponse
    };
  }

  narrateItemUse({ characterName, itemName, healed, hp, maxHp }: ItemUseNarrative): string {
    if (healed > 0) {
      return `O Mestre narra: ${characterName} usa ${itemName}, recuperando ${healed} pontos de vida (HP ${hp}/${maxHp}).`;
    }

    return `O Mestre narra: ${characterName} usa ${itemName}, mas já estava com a saúde cheia (HP ${hp}/${maxHp}).`;
  }
}