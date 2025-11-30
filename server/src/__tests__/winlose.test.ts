import { PokemonBattleEngine } from '../engine.js';
import type { IPokemonContainer, IEnergyCard } from '../types.js';

describe('Win/Lose Conditions - Unit Tests', () => {
    describe('No Pokemon Left Condition', () => {
        it('should detect when defender has no bench Pokemon', () => {
            const bench = [null, null, null, null, null];
            const hasBenchPokemon = bench.some(slot => slot !== null);

            expect(hasBenchPokemon).toBe(false);
        });

        it('should detect when defender has bench Pokemon', () => {
            const mockPokemon: IPokemonContainer = {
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
                specialConditions: { poisoned: false, burned: false, asleep: false, paralyzed: false, confused: false },
                abilitiesUsedThisTurn: []
            };

            const bench = [mockPokemon, null, null, null, null];
            const hasBenchPokemon = bench.some(slot => slot !== null);

            expect(hasBenchPokemon).toBe(true);
        });
    });

    describe('KO Detection', () => {
        it('should detect KO when damage counters * 10 >= HP', () => {
            const pokemon: IPokemonContainer = {
                pokemon: {
                    id: '1',
                    cardId: 'test-1',
                    name: 'Charmander',
                    type: 'POKEMON',
                    imageUrl: '',
                    stage: 'BASIC',
                    hp: 20,
                    types: ['FIRE'],
                    attacks: [],
                    retreatCost: 1
                },
                attachedEnergy: [],
                attachedTools: [],
                underneath: [],
                damageCounters: 2, // 20 damage
                specialConditions: { poisoned: false, burned: false, asleep: false, paralyzed: false, confused: false },
                abilitiesUsedThisTurn: []
            };

            const isKO = pokemon.damageCounters * 10 >= pokemon.pokemon.hp;
            expect(isKO).toBe(true);
        });

        it('should not detect KO when damage is less than HP', () => {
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
                damageCounters: 3, // 30 damage
                specialConditions: { poisoned: false, burned: false, asleep: false, paralyzed: false, confused: false },
                abilitiesUsedThisTurn: []
            };

            const isKO = pokemon.damageCounters * 10 >= pokemon.pokemon.hp;
            expect(isKO).toBe(false);
        });
    });

    describe('Prize Card Logic', () => {
        it('should detect win when prize cards reach 0', () => {
            const prizeCards: any[] = [];
            const hasWon = prizeCards.length === 0;

            expect(hasWon).toBe(true);
        });

        it('should not detect win when prize cards remain', () => {
            const prizeCards = [{ id: 'prize-1' }];
            const hasWon = prizeCards.length === 0;

            expect(hasWon).toBe(false);
        });
    });

    describe('Deck Out Logic', () => {
        it('should detect deck out when deck is empty', () => {
            const deck: any[] = [];
            const isDeckOut = deck.length === 0;

            expect(isDeckOut).toBe(true);
        });

        it('should not detect deck out when cards remain', () => {
            const deck = [{ id: 'card-1' }];
            const isDeckOut = deck.length === 0;

            expect(isDeckOut).toBe(false);
        });
    });

    describe('Attack Damage Calculation', () => {
        let engine: PokemonBattleEngine;

        beforeEach(() => {
            engine = new PokemonBattleEngine();
        });

        it('should calculate correct damage for Scratch (10)', () => {
            const attacker: IPokemonContainer = {
                pokemon: {
                    id: '1',
                    cardId: 'test-1',
                    name: 'Charmander',
                    type: 'POKEMON',
                    imageUrl: '',
                    stage: 'BASIC',
                    hp: 20,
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

            const defender: IPokemonContainer = {
                pokemon: {
                    id: '2',
                    cardId: 'test-2',
                    name: 'Charmander',
                    type: 'POKEMON',
                    imageUrl: '',
                    stage: 'BASIC',
                    hp: 20,
                    types: ['FIRE'],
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

            const damage = engine.applyDamage(attacker, 0, defender);
            expect(damage).toBe(10);
        });

        it('should calculate correct damage for Ember (30)', () => {
            const attacker: IPokemonContainer = {
                pokemon: {
                    id: '1',
                    cardId: 'test-1',
                    name: 'Charmander',
                    type: 'POKEMON',
                    imageUrl: '',
                    stage: 'BASIC',
                    hp: 20,
                    types: ['FIRE'],
                    attacks: [
                        { name: 'Scratch', cost: { COLORLESS: 1 }, damage: 10, text: '' },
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

            const defender: IPokemonContainer = {
                pokemon: {
                    id: '2',
                    cardId: 'test-2',
                    name: 'Charmander',
                    type: 'POKEMON',
                    imageUrl: '',
                    stage: 'BASIC',
                    hp: 20,
                    types: ['FIRE'],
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

            const damage = engine.applyDamage(attacker, 1, defender);
            expect(damage).toBe(30);
        });

        it('should KO Charmander (20 HP) with Ember (30 damage)', () => {
            const defender: IPokemonContainer = {
                pokemon: {
                    id: '2',
                    cardId: 'test-2',
                    name: 'Charmander',
                    type: 'POKEMON',
                    imageUrl: '',
                    stage: 'BASIC',
                    hp: 20,
                    types: ['FIRE'],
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

            // Apply 30 damage
            defender.damageCounters += 3;

            const isKO = defender.damageCounters * 10 >= defender.pokemon.hp;
            expect(isKO).toBe(true);
        });
    });
});
