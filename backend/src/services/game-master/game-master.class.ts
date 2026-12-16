import type { Params } from '@feathersjs/feathers';
import type { Application } from '../../declarations';
import type { GameMasterData } from './game-master.schema';

interface GameMasterResponse {
  response: string;
}

interface CharacterSheet {
  name?: string;
  class?: string;
  level?: number;
  hp?: number;
  attributes?: Record<string, number>;
}

const formatCharacterSheet = (sheet: CharacterSheet): string => {
  const parts: string[] = [];

  if (sheet.name !== undefined) parts.push(`Name: ${sheet.name}`);
  if (sheet.class !== undefined) parts.push(`Class: ${sheet.class}`);
  if (sheet.level !== undefined) parts.push(`Level: ${sheet.level}`);
  if (sheet.hp !== undefined) parts.push(`HP: ${sheet.hp}`);
  if (sheet.attributes && Object.keys(sheet.attributes).length > 0) {
    const attributes = Object.entries(sheet.attributes)
      .map(([key, value]) => `${key}=${value}`)
      .join(', ');
    parts.push(`Attributes: ${attributes}`);
  }

  return parts.join(', ');
};

export class GameMasterService {
  constructor(private app?: Application) {}

  private async resolveCharacterSheet(
    data: GameMasterData,
    params?: Params
  ): Promise<CharacterSheet | undefined> {
    const providedSheet = data.character ?? data.characterSheet ?? data.sheet;
    if (providedSheet) {
      return providedSheet as CharacterSheet;
    }

    if (data.characterId) {
      if (!this.app) {
        return undefined;
      }

      return (await this.app.service('characters').get(data.characterId, params)) as CharacterSheet;
    }

    // When no sheet was sent, try to read the authenticated player's character.
    if (this.app && params?.user) {
      try {
        const result: any = await this.app.service('characters').find({
          ...params,
          query: { $limit: 1 }
        });
        const character = Array.isArray(result) ? result[0] : result?.data?.[0];
        return character as CharacterSheet | undefined;
      } catch {
        return undefined;
      }
    }

    return undefined;
  }

  async create(data: GameMasterData, params?: Params): Promise<GameMasterResponse> {
    const playerAction = data.action;
    const characterSheet = await this.resolveCharacterSheet(data, params);

    console.log(`Player action received: ${playerAction}`);

    const sheetSummary = characterSheet ? formatCharacterSheet(characterSheet) : '';
    const aiResponse = sheetSummary
      ? `The Game Master considers the character sheet (${sheetSummary}) and ponders your action: "${playerAction}". What's your next move?`
      : `The Game Master ponders your action: "${playerAction}". What's your next move?`;

    return {
      response: aiResponse
    };
  }
}
