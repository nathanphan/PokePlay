import type {
  ICard,
  IPokemonCard,
  IEnergyCard,
  IPlayerBoard,
  IPokemonContainer,
  EnergyType,
  IAttack
} from './types.js'; // Assuming types are defined in a separate file or we can inline them for the prototype

// --- INLINED TYPES FOR PROTOTYPE COMPLETENESS ---
// (In a real app, these would be imported)

export type CardType = 'POKEMON' | 'ENERGY' | 'TRAINER';
export type PokemonStage = 'BASIC' | 'STAGE_1' | 'STAGE_2';

export interface ICardBase {
  id: string;
  name: string;
  type: CardType;
}

export interface IEnergyCard extends ICardBase {
  type: 'ENERGY';
  energyType: EnergyType;
  providedEnergy: Partial<Record<EnergyType, number>>;
}

export interface IPokemonCard extends ICardBase {
  type: 'POKEMON';
  hp: number;
  types: EnergyType[];
  attacks: IAttack[];
  weakness?: { type: EnergyType; value: number };
  resistance?: { type: EnergyType; value: number };
  retreatCost: number;
}

export interface IAttack {
  name: string;
  cost: Partial<Record<EnergyType, number>>;
  damage: number;
  text: string;
}

export interface IPokemonContainer {
  pokemon: IPokemonCard;
  attachedEnergy: IEnergyCard[];
  damageCounters: number;
  specialConditions: {
    poisoned: boolean;
    burned: boolean;
    asleep: boolean;
    paralyzed: boolean;
    confused: boolean;
  };
}

// --- ENGINE IMPLEMENTATION ---

export class PokemonBattleEngine {

  /**
   * Checks if a Pokemon has enough energy to perform an attack.
   * Handles Colorless energy requirements (any energy type satisfies Colorless).
   */
  public canAttack(pokemon: IPokemonContainer, attackIndex: number): boolean {
    const attack = pokemon.pokemon.attacks[attackIndex];
    if (!attack) throw new Error("Invalid attack index");

    const cost = attack.cost;
    const attached = this.calculateAttachedEnergy(pokemon.attachedEnergy);

    // 1. Check specific energy requirements (e.g., Fire, Water)
    let remainingColorlessNeeded = cost.COLORLESS || 0;

    for (const [type, amount] of Object.entries(cost)) {
      if (type === 'COLORLESS') continue;

      const energyType = type as EnergyType;
      const required = amount as number;
      const available = attached[energyType] || 0;

      if (available < required) {
        return false; // Not enough specific energy
      }

      // Subtract used specific energy from the pool for Colorless calculation
      // (In reality, specific energy cards provide specific energy, but for checking sufficiency:
      // We just need to ensure we have *at least* the required specific energy.
      // The "excess" specific energy can count towards Colorless.)
    }

    // 2. Check Colorless requirements
    // Calculate total energy available
    let totalEnergy = 0;
    for (const amount of Object.values(attached)) {
      totalEnergy += amount;
    }

    // Calculate total specific energy required (excluding Colorless)
    let totalSpecificRequired = 0;
    for (const [type, amount] of Object.entries(cost)) {
      if (type !== 'COLORLESS') {
        totalSpecificRequired += amount as number;
      }
    }

    // The remaining energy (total - specific used) must be >= colorless cost
    return (totalEnergy - totalSpecificRequired) >= remainingColorlessNeeded;
  }

  /**
   * Calculates the total damage to be applied to the defender.
   * Applies Weakness and Resistance.
   */
  public applyDamage(attacker: IPokemonContainer, attackIndex: number, defender: IPokemonContainer): number {
    const attack = attacker.pokemon.attacks[attackIndex];
    let damage = attack.damage;

    // 1. Apply Weakness (x2)
    // If defender has weakness to attacker's type
    // Note: Pokemon can have multiple types, usually we check if *any* matches
    const isWeak = attacker.pokemon.types.some((t: EnergyType) => t === defender.pokemon.weakness?.type);
    if (isWeak && defender.pokemon.weakness) {
      damage *= defender.pokemon.weakness.value;
    }

    // 2. Apply Resistance (-30 usually)
    const isResistant = attacker.pokemon.types.some((t: EnergyType) => t === defender.pokemon.resistance?.type);
    if (isResistant && defender.pokemon.resistance) {
      damage -= defender.pokemon.resistance.value;
    }

    // Damage cannot be negative
    return Math.max(0, damage);
  }

  /**
   * Resolves Special Conditions at the end of a turn (Pokemon Checkup).
   * - Poison: Put 1 damage counter.
   * - Burn: Put 2 damage counters, flip coin (50% chance) to heal.
   * - Sleep: Flip coin to wake up.
   * - Paralysis: Automatically removed if it was the end of the player's turn who was paralyzed (usually lasts 1 turn).
   *   (Note: The rule is Paralysis lasts until the end of your NEXT turn. 
   *    Simplification: We flip/check here.)
   */
  public resolveSpecialConditions(pokemon: IPokemonContainer): string[] {
    const logs: string[] = [];
    const conditions = pokemon.specialConditions;

    // 1. Poison
    if (conditions.poisoned) {
      pokemon.damageCounters += 1; // 10 damage
      logs.push(`${pokemon.pokemon.name} took 10 damage from Poison.`);
    }

    // 2. Burn
    if (conditions.burned) {
      pokemon.damageCounters += 2; // 20 damage
      logs.push(`${pokemon.pokemon.name} took 20 damage from Burn.`);

      // Flip coin to heal
      const flip = Math.random() > 0.5; // True = Heads
      if (flip) {
        conditions.burned = false;
        logs.push(`${pokemon.pokemon.name} healed from Burn.`);
      } else {
        logs.push(`${pokemon.pokemon.name} remains Burned.`);
      }
    }

    // 3. Sleep
    if (conditions.asleep) {
      const flip = Math.random() > 0.5;
      if (flip) {
        conditions.asleep = false;
        logs.push(`${pokemon.pokemon.name} woke up.`);
      } else {
        logs.push(`${pokemon.pokemon.name} is still asleep.`);
      }
    }

    // 4. Paralysis
    // Usually removed after the player's turn ends. 
    // This logic depends on *whose* turn just ended. 
    // For this prototype, we'll assume this runs at the end of the turn of the player who owns the Pokemon?
    // Actually, Pokemon Checkup happens between turns.
    // Paralysis removal is complex: "After your turn, if your Pokemon is Paralyzed, it stays Paralyzed. After your opponent's turn (your next turn start), it recovers."
    // We will leave Paralysis logic to the Game Loop state machine for now.

    return logs;
  }

  // --- HELPER ---

  private calculateAttachedEnergy(attached: IEnergyCard[]): Record<EnergyType, number> {
    const total: Record<string, number> = {};

    for (const card of attached) {
      for (const [type, amount] of Object.entries(card.providedEnergy)) {
        total[type] = (total[type] || 0) + (amount as number);
      }
    }

    return total as Record<EnergyType, number>;
  }
}
