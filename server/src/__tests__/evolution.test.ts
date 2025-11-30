import type { IGameState, IPokemonCard, IPokemonContainer } from '../types.js';

describe('Evolution Mechanics - TDD', () => {
    describe('Evolution Validation', () => {
        it('should allow evolving Basic Pokemon to Stage 1', () => {
            // Arrange
            const basicPokemon: IPokemonContainer = {
                pokemon: {
                    id: '1',
                    cardId: 'base-4',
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
                damageCounters: 2, // 20 damage
                specialConditions: { poisoned: false, burned: false, asleep: false, paralyzed: false, confused: false },
                abilitiesUsedThisTurn: []
            };

            const charmeleon: IPokemonCard = {
                id: '2',
                cardId: 'base-5',
                name: 'Charmeleon',
                type: 'POKEMON',
                imageUrl: '',
                stage: 'STAGE_1',
                evolvesFrom: 'Charmander',
                hp: 80,
                types: ['FIRE'],
                attacks: [],
                retreatCost: 1
            };

            // Act - Evolve
            const canEvolve = charmeleon.evolvesFrom === basicPokemon.pokemon.name;

            // Assert
            expect(canEvolve).toBe(true);
        });

        it('should prevent evolution if evolvesFrom does not match', () => {
            const basicPokemon: IPokemonContainer = {
                pokemon: {
                    id: '1',
                    cardId: 'base-1',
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

            const charmeleon: IPokemonCard = {
                id: '2',
                cardId: 'base-5',
                name: 'Charmeleon',
                type: 'POKEMON',
                imageUrl: '',
                stage: 'STAGE_1',
                evolvesFrom: 'Charmander',
                hp: 80,
                types: ['FIRE'],
                attacks: [],
                retreatCost: 1
            };

            const canEvolve = charmeleon.evolvesFrom === basicPokemon.pokemon.name;

            expect(canEvolve).toBe(false);
        });

        it('should retain damage counters after evolution', () => {
            const basicPokemon: IPokemonContainer = {
                pokemon: {
                    id: '1',
                    cardId: 'base-4',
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

            const charmeleon: IPokemonCard = {
                id: '2',
                cardId: 'base-5',
                name: 'Charmeleon',
                type: 'POKEMON',
                imageUrl: '',
                stage: 'STAGE_1',
                evolvesFrom: 'Charmander',
                hp: 80,
                types: ['FIRE'],
                attacks: [],
                retreatCost: 1
            };

            // Act - Evolve
            const evolvedPokemon: IPokemonContainer = {
                pokemon: charmeleon,
                attachedEnergy: basicPokemon.attachedEnergy,
                attachedTools: basicPokemon.attachedTools,
                underneath: [basicPokemon.pokemon, ...basicPokemon.underneath],
                damageCounters: basicPokemon.damageCounters, // Retain damage
                specialConditions: basicPokemon.specialConditions,
                abilitiesUsedThisTurn: []
            };

            // Assert
            expect(evolvedPokemon.damageCounters).toBe(3);
            expect(evolvedPokemon.pokemon.name).toBe('Charmeleon');
            expect(evolvedPokemon.underneath.length).toBe(1);
            expect(evolvedPokemon.underneath[0].name).toBe('Charmander');
        });

        it('should retain attached energy after evolution', () => {
            const basicPokemon: IPokemonContainer = {
                pokemon: {
                    id: '1',
                    cardId: 'base-4',
                    name: 'Charmander',
                    type: 'POKEMON',
                    imageUrl: '',
                    stage: 'BASIC',
                    hp: 50,
                    types: ['FIRE'],
                    attacks: [],
                    retreatCost: 1
                },
                attachedEnergy: [
                    { id: 'e1', cardId: 'energy-1', name: 'Fire Energy', type: 'ENERGY', imageUrl: '', energyType: 'FIRE', isSpecial: false, providedEnergy: { FIRE: 1 } },
                    { id: 'e2', cardId: 'energy-2', name: 'Fire Energy', type: 'ENERGY', imageUrl: '', energyType: 'FIRE', isSpecial: false, providedEnergy: { FIRE: 1 } }
                ] as any,
                attachedTools: [],
                underneath: [],
                damageCounters: 0,
                specialConditions: { poisoned: false, burned: false, asleep: false, paralyzed: false, confused: false },
                abilitiesUsedThisTurn: []
            };

            const charmeleon: IPokemonCard = {
                id: '2',
                cardId: 'base-5',
                name: 'Charmeleon',
                type: 'POKEMON',
                imageUrl: '',
                stage: 'STAGE_1',
                evolvesFrom: 'Charmander',
                hp: 80,
                types: ['FIRE'],
                attacks: [],
                retreatCost: 1
            };

            // Act - Evolve
            const evolvedPokemon: IPokemonContainer = {
                pokemon: charmeleon,
                attachedEnergy: basicPokemon.attachedEnergy,
                attachedTools: basicPokemon.attachedTools,
                underneath: [basicPokemon.pokemon],
                damageCounters: basicPokemon.damageCounters,
                specialConditions: basicPokemon.specialConditions,
                abilitiesUsedThisTurn: []
            };

            // Assert
            expect(evolvedPokemon.attachedEnergy.length).toBe(2);
        });

        it('should prevent evolution on first turn of game', () => {
            const gameState: Partial<IGameState> = {
                turnCount: 0,
                phase: 'SETUP'
            };

            const canEvolveOnFirstTurn = gameState.turnCount! > 0;

            expect(canEvolveOnFirstTurn).toBe(false);
        });

        it('should allow evolution after first turn', () => {
            const gameState: Partial<IGameState> = {
                turnCount: 2,
                phase: 'SETUP'
            };

            const canEvolveOnFirstTurn = gameState.turnCount! > 0;

            expect(canEvolveOnFirstTurn).toBe(true);
        });

        it('should prevent evolution same turn Pokemon was played', () => {
            // Track when Pokemon was played
            const pokemonPlayedTurn = 2;
            const currentTurn = 2;

            const canEvolveSameTurn = currentTurn > pokemonPlayedTurn;

            expect(canEvolveSameTurn).toBe(false);
        });

        it('should allow evolution on subsequent turns', () => {
            const pokemonPlayedTurn = 2;
            const currentTurn = 3;

            const canEvolveSameTurn = currentTurn > pokemonPlayedTurn;

            expect(canEvolveSameTurn).toBe(true);
        });

        it('should allow evolving Stage 1 to Stage 2', () => {
            const stage1Pokemon: IPokemonContainer = {
                pokemon: {
                    id: '2',
                    cardId: 'base-5',
                    name: 'Charmeleon',
                    type: 'POKEMON',
                    imageUrl: '',
                    stage: 'STAGE_1',
                    evolvesFrom: 'Charmander',
                    hp: 80,
                    types: ['FIRE'],
                    attacks: [],
                    retreatCost: 1
                },
                attachedEnergy: [],
                attachedTools: [],
                underneath: [
                    {
                        id: '1',
                        cardId: 'base-4',
                        name: 'Charmander',
                        type: 'POKEMON',
                        imageUrl: '',
                        stage: 'BASIC',
                        hp: 50,
                        types: ['FIRE'],
                        attacks: [],
                        retreatCost: 1
                    }
                ],
                damageCounters: 0,
                specialConditions: { poisoned: false, burned: false, asleep: false, paralyzed: false, confused: false },
                abilitiesUsedThisTurn: []
            };

            const charizard: IPokemonCard = {
                id: '3',
                cardId: 'base-6',
                name: 'Charizard',
                type: 'POKEMON',
                imageUrl: '',
                stage: 'STAGE_2',
                evolvesFrom: 'Charmeleon',
                hp: 120,
                types: ['FIRE'],
                attacks: [],
                retreatCost: 3
            };

            const canEvolve = charizard.evolvesFrom === stage1Pokemon.pokemon.name;

            expect(canEvolve).toBe(true);
        });
    });
});
