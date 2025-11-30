import { PokemonBattleEngine } from '../engine.js';
import type { IPokemonContainer, IEnergyCard, EnergyType } from '../types.js';

describe('PokemonBattleEngine', () => {
    let engine: PokemonBattleEngine;

    beforeEach(() => {
        engine = new PokemonBattleEngine();
    });

    describe('canAttack', () => {
        it('should return true when Pokemon has exact energy for attack', () => {
            const pokemon: IPokemonContainer = {
                pokemon: {
                    id: '1',
                    cardId: 'test-1',
                    name: 'Charmander',
                    type: 'POKEMON',
                    imageUrl: '',
                    stage: 'BASIC',
                    hp: 50,
                    types: ['FIRE'],
                    attacks: [
                        { name: 'Ember', cost: { FIRE: 1, COLORLESS: 1 }, damage: 30, text: '' }
                    ],
                    retreatCost: 1
                },
                attachedEnergy: [
                    { id: '1', cardId: 'e1', name: 'Fire Energy', type: 'ENERGY', imageUrl: '', energyType: 'FIRE', isSpecial: false, providedEnergy: { FIRE: 1 } },
                    { id: '2', cardId: 'e2', name: 'Fire Energy', type: 'ENERGY', imageUrl: '', energyType: 'FIRE', isSpecial: false, providedEnergy: { FIRE: 1 } }
                ] as IEnergyCard[],
                attachedTools: [],
                underneath: [],
                damageCounters: 0,
                specialConditions: { poisoned: false, burned: false, asleep: false, paralyzed: false, confused: false },
                abilitiesUsedThisTurn: []
            };

            expect(engine.canAttack(pokemon, 0)).toBe(true);
        });

        it('should return false when Pokemon does not have enough energy', () => {
            const pokemon: IPokemonContainer = {
                pokemon: {
                    id: '1',
                    cardId: 'test-1',
                    name: 'Charmander',
                    type: 'POKEMON',
                    imageUrl: '',
                    stage: 'BASIC',
                    hp: 50,
                    types: ['FIRE'],
                    attacks: [
                        { name: 'Ember', cost: { FIRE: 2 }, damage: 30, text: '' }
                    ],
                    retreatCost: 1
                },
                attachedEnergy: [
                    { id: '1', cardId: 'e1', name: 'Fire Energy', type: 'ENERGY', imageUrl: '', energyType: 'FIRE', isSpecial: false, providedEnergy: { FIRE: 1 } }
                ] as IEnergyCard[],
                attachedTools: [],
                underneath: [],
                damageCounters: 0,
                specialConditions: { poisoned: false, burned: false, asleep: false, paralyzed: false, confused: false },
                abilitiesUsedThisTurn: []
            };

            expect(engine.canAttack(pokemon, 0)).toBe(false);
        });

        it('should return true when Pokemon has colorless energy requirement', () => {
            const pokemon: IPokemonContainer = {
                pokemon: {
                    id: '1',
                    cardId: 'test-1',
                    name: 'Charmander',
                    type: 'POKEMON',
                    imageUrl: '',
                    stage: 'BASIC',
                    hp: 50,
                    types: ['FIRE'],
                    attacks: [
                        { name: 'Scratch', cost: { COLORLESS: 1 }, damage: 10, text: '' }
                    ],
                    retreatCost: 1
                },
                attachedEnergy: [
                    { id: '1', cardId: 'e1', name: 'Fire Energy', type: 'ENERGY', imageUrl: '', energyType: 'FIRE', isSpecial: false, providedEnergy: { FIRE: 1 } }
                ] as IEnergyCard[],
                attachedTools: [],
                underneath: [],
                damageCounters: 0,
                specialConditions: { poisoned: false, burned: false, asleep: false, paralyzed: false, confused: false },
                abilitiesUsedThisTurn: []
            };

            expect(engine.canAttack(pokemon, 0)).toBe(true);
        });

        it('should throw error for invalid attack index', () => {
            const pokemon: IPokemonContainer = {
                pokemon: {
                    id: '1',
                    cardId: 'test-1',
                    name: 'Charmander',
                    type: 'POKEMON',
                    imageUrl: '',
                    stage: 'BASIC',
                    hp: 50,
                    types: ['FIRE'],
                    attacks: [
                        { name: 'Scratch', cost: { COLORLESS: 1 }, damage: 10, text: '' }
                    ],
                    retreatCost: 1
                },
                attachedEnergy: [],
                attachedTools: [],
                underneath: [],
                damageCounters: 0,
                specialConditions: { poisoned: false, burned: false, asleep: false, paralyzed: false, confused: false },
                abilitiesUsedThisTurn: []
            };

            expect(() => engine.canAttack(pokemon, 5)).toThrow('Invalid attack index');
        });
    });

    describe('applyDamage', () => {
        it('should return base damage when no weakness or resistance', () => {
            const attacker: IPokemonContainer = {
                pokemon: {
                    id: '1',
                    cardId: 'test-1',
                    name: 'Charmander',
                    type: 'POKEMON',
                    imageUrl: '',
                    stage: 'BASIC',
                    hp: 50,
                    types: ['FIRE'],
                    attacks: [
                        { name: 'Ember', cost: { FIRE: 1 }, damage: 30, text: '' }
                    ],
                    retreatCost: 1
                },
                attachedEnergy: [],
                attachedTools: [],
                underneath: [],
                damageCounters: 0,
                specialConditions: { poisoned: false, burned: false, asleep: false, paralyzed: false, confused: false },
                abilitiesUsedThisTurn: []
            };

            const defender: IPokemonContainer = {
                pokemon: {
                    id: '2',
                    cardId: 'test-2',
                    name: 'Pikachu',
                    type: 'POKEMON',
                    imageUrl: '',
                    stage: 'BASIC',
                    hp: 50,
                    types: ['LIGHTNING'],
                    attacks: [],
                    retreatCost: 1
                },
                attachedEnergy: [],
                attachedTools: [],
                underneath: [],
                damageCounters: 0,
                specialConditions: { poisoned: false, burned: false, asleep: false, paralyzed: false, confused: false },
                abilitiesUsedThisTurn: []
            };

            expect(engine.applyDamage(attacker, 0, defender)).toBe(30);
        });

        it('should apply weakness multiplier (x2)', () => {
            const attacker: IPokemonContainer = {
                pokemon: {
                    id: '1',
                    cardId: 'test-1',
                    name: 'Squirtle',
                    type: 'POKEMON',
                    imageUrl: '',
                    stage: 'BASIC',
                    hp: 50,
                    types: ['WATER'],
                    attacks: [
                        { name: 'Water Gun', cost: { WATER: 1 }, damage: 20, text: '' }
                    ],
                    retreatCost: 1
                },
                attachedEnergy: [],
                attachedTools: [],
                underneath: [],
                damageCounters: 0,
                specialConditions: { poisoned: false, burned: false, asleep: false, paralyzed: false, confused: false },
                abilitiesUsedThisTurn: []
            };

            const defender: IPokemonContainer = {
                pokemon: {
                    id: '2',
                    cardId: 'test-2',
                    name: 'Charmander',
                    type: 'POKEMON',
                    imageUrl: '',
                    stage: 'BASIC',
                    hp: 50,
                    types: ['FIRE'],
                    attacks: [],
                    weakness: { type: 'WATER', value: 2 },
                    retreatCost: 1
                },
                attachedEnergy: [],
                attachedTools: [],
                underneath: [],
                damageCounters: 0,
                specialConditions: { poisoned: false, burned: false, asleep: false, paralyzed: false, confused: false },
                abilitiesUsedThisTurn: []
            };

            expect(engine.applyDamage(attacker, 0, defender)).toBe(40); // 20 * 2
        });

        it('should apply resistance (-30)', () => {
            const attacker: IPokemonContainer = {
                pokemon: {
                    id: '1',
                    cardId: 'test-1',
                    name: 'Charmander',
                    type: 'POKEMON',
                    imageUrl: '',
                    stage: 'BASIC',
                    hp: 50,
                    types: ['FIRE'],
                    attacks: [
                        { name: 'Ember', cost: { FIRE: 1 }, damage: 30, text: '' }
                    ],
                    retreatCost: 1
                },
                attachedEnergy: [],
                attachedTools: [],
                underneath: [],
                damageCounters: 0,
                specialConditions: { poisoned: false, burned: false, asleep: false, paralyzed: false, confused: false },
                abilitiesUsedThisTurn: []
            };

            const defender: IPokemonContainer = {
                pokemon: {
                    id: '2',
                    cardId: 'test-2',
                    name: 'Bulbasaur',
                    type: 'POKEMON',
                    imageUrl: '',
                    stage: 'BASIC',
                    hp: 50,
                    types: ['GRASS'],
                    attacks: [],
                    resistance: { type: 'FIRE', value: 30 },
                    retreatCost: 1
                },
                attachedEnergy: [],
                attachedTools: [],
                underneath: [],
                damageCounters: 0,
                specialConditions: { poisoned: false, burned: false, asleep: false, paralyzed: false, confused: false },
                abilitiesUsedThisTurn: []
            };

            expect(engine.applyDamage(attacker, 0, defender)).toBe(0); // 30 - 30 = 0 (min 0)
        });

        it('should not allow negative damage', () => {
            const attacker: IPokemonContainer = {
                pokemon: {
                    id: '1',
                    cardId: 'test-1',
                    name: 'Charmander',
                    type: 'POKEMON',
                    imageUrl: '',
                    stage: 'BASIC',
                    hp: 50,
                    types: ['FIRE'],
                    attacks: [
                        { name: 'Scratch', cost: { COLORLESS: 1 }, damage: 10, text: '' }
                    ],
                    retreatCost: 1
                },
                attachedEnergy: [],
                attachedTools: [],
                underneath: [],
                damageCounters: 0,
                specialConditions: { poisoned: false, burned: false, asleep: false, paralyzed: false, confused: false },
                abilitiesUsedThisTurn: []
            };

            const defender: IPokemonContainer = {
                pokemon: {
                    id: '2',
                    cardId: 'test-2',
                    name: 'Bulbasaur',
                    type: 'POKEMON',
                    imageUrl: '',
                    stage: 'BASIC',
                    hp: 50,
                    types: ['GRASS'],
                    attacks: [],
                    resistance: { type: 'FIRE', value: 30 },
                    retreatCost: 1
                },
                attachedEnergy: [],
                attachedTools: [],
                underneath: [],
                damageCounters: 0,
                specialConditions: { poisoned: false, burned: false, asleep: false, paralyzed: false, confused: false },
                abilitiesUsedThisTurn: []
            };

            expect(engine.applyDamage(attacker, 0, defender)).toBe(0);
        });
    });

    describe('resolveSpecialConditions', () => {
        it('should apply poison damage (10)', () => {
            const pokemon: IPokemonContainer = {
                pokemon: {
                    id: '1',
                    cardId: 'test-1',
                    name: 'Charmander',
                    type: 'POKEMON',
                    imageUrl: '',
                    stage: 'BASIC',
                    hp: 50,
                    types: ['FIRE'],
                    attacks: [],
                    retreatCost: 1
                },
                attachedEnergy: [],
                attachedTools: [],
                underneath: [],
                damageCounters: 0,
                specialConditions: { poisoned: true, burned: false, asleep: false, paralyzed: false, confused: false },
                abilitiesUsedThisTurn: []
            };

            const logs = engine.resolveSpecialConditions(pokemon);

            expect(pokemon.damageCounters).toBe(1);
            expect(logs).toContain('Charmander took 10 damage from Poison.');
        });

        it('should apply burn damage (20)', () => {
            const pokemon: IPokemonContainer = {
                pokemon: {
                    id: '1',
                    cardId: 'test-1',
                    name: 'Charmander',
                    type: 'POKEMON',
                    imageUrl: '',
                    stage: 'BASIC',
                    hp: 50,
                    types: ['FIRE'],
                    attacks: [],
                    retreatCost: 1
                },
                attachedEnergy: [],
                attachedTools: [],
                underneath: [],
                damageCounters: 0,
                specialConditions: { poisoned: false, burned: true, asleep: false, paralyzed: false, confused: false },
                abilitiesUsedThisTurn: []
            };

            const logs = engine.resolveSpecialConditions(pokemon);

            expect(pokemon.damageCounters).toBe(2);
            expect(logs[0]).toBe('Charmander took 20 damage from Burn.');
            // Second log is random (heal or remain burned)
        });

        it('should handle multiple special conditions', () => {
            const pokemon: IPokemonContainer = {
                pokemon: {
                    id: '1',
                    cardId: 'test-1',
                    name: 'Charmander',
                    type: 'POKEMON',
                    imageUrl: '',
                    stage: 'BASIC',
                    hp: 50,
                    types: ['FIRE'],
                    attacks: [],
                    retreatCost: 1
                },
                attachedEnergy: [],
                attachedTools: [],
                underneath: [],
                damageCounters: 0,
                specialConditions: { poisoned: true, burned: true, asleep: false, paralyzed: false, confused: false },
                abilitiesUsedThisTurn: []
            };

            const logs = engine.resolveSpecialConditions(pokemon);

            expect(pokemon.damageCounters).toBe(3); // 1 from poison + 2 from burn
            expect(logs.length).toBeGreaterThanOrEqual(2);
        });
    });
});
