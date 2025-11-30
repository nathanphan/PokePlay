# Technical Specification: Multiplayer Pokemon TCG

## 1. Advanced Data Modeling (TypeScript Interfaces)

### Card Models
We distinguish card types using a discriminated union `CardType`.

```typescript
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
```

### Player Board & Game State
The `IPlayerBoard` handles the physical stacking mechanics.

```typescript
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
```

## 2. The "Setup Phase" & Mulligan Logic

The setup phase follows a strict sequence to ensure fair play.

1.  **Handshake & Deck Validation**: Both players connect, decks are validated (60 cards, max 4 copies except basic energy).
2.  **Shuffle & Draw**:
    - Server shuffles both decks.
    - Each player draws 7 cards.
3.  **Basic Pokemon Check**:
    - Server checks each hand for at least one `IPokemonCard` with `stage: 'BASIC'`.
    - **If both have Basic**: Proceed to Step 4.
    - **If one has no Basic**:
        - Reveal hand to opponent (send `REVEAL_HAND` event).
        - Shuffle hand back into deck.
        - Draw 7 new cards.
        - **Opponent Penalty**: Opponent may draw 1 extra card (optional). This repeats until a Basic is found.
    - **If both have no Basic**: Both mulligan (no penalty).
4.  **Place Active & Bench**:
    - Players select 1 Basic Pokemon for Active Spot (Face Down).
    - Players may place up to 5 Basic Pokemon on Bench (Face Down).
5.  **Set Prizes**:
    - Top 6 cards of deck are moved to `prizeCards`.
6.  **Reveal**:
    - All Face Down Pokemon are revealed.
    - Game Start.

## 3. Game Loop & State Machine (FSM)

### States
`WAITING_FOR_OPPONENT` -> `SETUP` -> `PLAYER_TURN` -> `OPPONENT_TURN` -> `GAME_OVER`

### PLAYER_TURN Sub-Phases

1.  **Draw Phase**:
    - Automatic: Player draws 1 card.
    - Check: If deck empty -> LOSE.
2.  **Main Phase** (Any order):
    - **Attach Energy**: Once per turn. Drag energy from hand to Active or Bench.
    - **Play Basic**: Put Basic Pokemon from hand to Bench (if space).
    - **Evolve**: Play Stage 1 on Basic, or Stage 2 on Stage 1.
        - *Constraint*: Cannot evolve on first turn or same turn played.
    - **Play Trainer**:
        - Item: Unlimited.
        - Supporter: Once per turn.
        - Stadium: Once per turn.
    - **Retreat**:
        - Pay retreat cost (discard energy).
        - Switch Active with Bench.
        - Clears Special Conditions.
    - **Use Abilities**: If applicable.
3.  **Attack Phase**:
    - Select Attack.
    - **Constraint**: Player 1 cannot attack on their first turn.
    - **Check Cost**: Verify attached energy meets requirements.
    - **Apply Damage**:
        - Base Damage.
        - Apply Weakness (x2).
        - Apply Resistance (-30).
        - Apply Effects (e.g., discard energy, status).
    - **Check KO**:
        - If HP <= Damage: Pokemon KO.
        - Opponent takes Prize(s).
        - If Prizes = 0 -> WIN.
        - If Opponent has no Bench -> WIN.
    - **End Turn**.
4.  **Between-Turns Phase**:
    - **Poison**: Place 1 damage counter.
    - **Burn**: Place 2 damage counters, flip coin to heal.
    - **Sleep/Paralysis**: Flip coin to wake up / remove paralysis.

## 4. Real-time Synchronization (Socket.io Events)

### Client -> Server (Actions)
- `JOIN_GAME(deckId)`
- `SETUP_ACTIONS(activeId, benchIds[])`
- `PLAY_CARD(cardId, targetId?)`
- `ATTACH_ENERGY(cardId, targetId)`
- `USE_ABILITY(abilityId, targetId?)`
- `RETREAT(targetBenchId, energyDiscardIds[])`
- `ATTACK(attackIndex)`
- `END_TURN`

### Server -> Client (Updates)
- `GAME_STATE_UPDATE(partialState)`:
    - **Privacy Constraint**: When sending `IPlayerBoard` for the opponent, the `hand` array must be masked (e.g., replaced with `{ count: 5 }` or empty objects) unless a card is explicitly revealed. Face-down cards on board should also be masked.
- `ACTION_LOG(message)`: "Player 1 attached Fire Energy to Charizard."
- `REQUEST_DECISION(type, options)`:
    - Used for "Select a Pokemon to switch in" after KO.
    - Used for "Search deck for a card" (server sends deck, client picks, server validates).
- `ANIMATION_TRIGGER(type, sourceId, targetId)`: For frontend visual cues.

## 5. Core Engine Implementation (Prototype)
(See `src/engine.ts`)
