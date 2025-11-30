export type CardType = 'POKEMON' | 'ENERGY' | 'TRAINER';
export type PokemonStage = 'BASIC' | 'STAGE_1' | 'STAGE_2';
export type EnergyType = 'FIRE' | 'WATER' | 'GRASS' | 'LIGHTNING' | 'PSYCHIC' | 'FIGHTING' | 'DARKNESS' | 'METAL' | 'FAIRY' | 'DRAGON' | 'COLORLESS';

export interface ICardBase {
    id: string; // Unique instance ID
    cardId: string; // Database ID (e.g., "base1-4")
    name: string;
    type: CardType;
    imageUrl: string;
}

export interface IEnergyCard extends ICardBase {
    type: 'ENERGY';
    energyType: EnergyType;
    isSpecial: boolean; // For Double Colorless, etc.
    providedEnergy: Partial<Record<EnergyType, number>>; // e.g. { COLORLESS: 2 }
}

export interface ITrainerCard extends ICardBase {
    type: 'TRAINER';
    trainerType: 'ITEM' | 'SUPPORTER' | 'STADIUM' | 'TOOL';
    effectId: string; // Reference to effect logic
}

export interface IAttack {
    name: string;
    cost: Partial<Record<EnergyType, number>>; // e.g. { FIRE: 2, COLORLESS: 1 }
    damage: number;
    text: string;
    effectId?: string;
}

export interface IPokemonCard extends ICardBase {
    type: 'POKEMON';
    stage: PokemonStage;
    evolvesFrom?: string; // Name of pre-evolution
    hp: number;
    types: EnergyType[];
    attacks: IAttack[];
    weakness?: { type: EnergyType; value: number }; // e.g. x2
    resistance?: { type: EnergyType; value: number }; // e.g. -30
    retreatCost: number; // Number of Colorless energy
}

export type ICard = IPokemonCard | IEnergyCard | ITrainerCard;

export interface IAttachedCard {
    card: ICard;
    order: number; // For rendering stack order
}

export interface IPokemonContainer {
    pokemon: IPokemonCard; // The top card
    underneath: ICard[]; // Previous evolutions
    attachedEnergy: IEnergyCard[];
    attachedTools: ITrainerCard[];
    damageCounters: number; // 1 counter = 10 damage
    specialConditions: {
        poisoned: boolean;
        burned: boolean;
        asleep: boolean;
        paralyzed: boolean;
        confused: boolean;
    };
    abilitiesUsedThisTurn: string[];
    turnPlayed?: number; // Track when Pokemon was played for evolution rules
}

export interface IPlayerBoard {
    playerId: string;
    active: IPokemonContainer | null;
    bench: (IPokemonContainer | null)[]; // Max 5
    deck: ICard[];
    hand: ICard[];
    discardPile: ICard[];
    prizeCards: ICard[]; // Face down usually, but modeled as known to server
    supporterPlayedThisTurn: boolean;
    energyAttachedThisTurn: boolean;
}

export type GamePhase = 'WAITING_FOR_OPPONENT' | 'SETUP' | 'PLAYER_TURN' | 'OPPONENT_TURN' | 'GAME_OVER' | 'FINISHED';

export interface IGameState {
    id: string;
    players: {
        [playerId: string]: IPlayerBoard;
    };
    turnOrder: string[]; // [player1Id, player2Id]
    currentTurnPlayer: string;
    phase: GamePhase;
    turnCount: number;
    winner: string | null;
}
