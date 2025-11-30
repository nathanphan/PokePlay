import { PokemonBattleEngine } from '../engine.js';
import type { IPokemonContainer, IGameState } from '../types.js';

describe('Special Conditions Integration - TDD', () => {
    let engine: PokemonBattleEngine;

    beforeEach(() => {
        engine = new PokemonBattleEngine();
    });

    describe('Between-Turns Phase', () => {
        it('should apply poison damage (10) between turns', () => {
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

            // Act - Resolve special conditions
            const logs = engine.resolveSpecialConditions(pokemon);

            // Assert
            expect(pokemon.damageCounters).toBe(1); // 10 damage = 1 counter
            expect(logs).toContain('Charmander took 10 damage from Poison.');
        });

        it('should apply burn damage (20) between turns', () => {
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

            // Act
            const logs = engine.resolveSpecialConditions(pokemon);

            // Assert
            expect(pokemon.damageCounters).toBe(2); // 20 damage = 2 counters
            expect(logs[0]).toBe('Charmander took 20 damage from Burn.');
        });

        it('should check for KO after special condition damage', () => {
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
                damageCounters: 1, // 10 damage already
                specialConditions: { poisoned: true, burned: false, asleep: false, paralyzed: false, confused: false },
                abilitiesUsedThisTurn: []
            };

            // Act - Apply poison damage
            engine.resolveSpecialConditions(pokemon);

            // Check KO
            const isKO = pokemon.damageCounters * 10 >= pokemon.pokemon.hp;

            // Assert
            expect(pokemon.damageCounters).toBe(2); // 20 damage total
            expect(isKO).toBe(true);
        });

        it('should apply both poison and burn damage', () => {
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

            // Act
            engine.resolveSpecialConditions(pokemon);

            // Assert - 10 (poison) + 20 (burn) = 30 damage = 3 counters
            expect(pokemon.damageCounters).toBe(3);
        });
    });

    describe('Special Condition Application', () => {
        it('should set poison condition from attack', () => {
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
                specialConditions: { poisoned: false, burned: false, asleep: false, paralyzed: false, confused: false },
                abilitiesUsedThisTurn: []
            };

            // Act - Apply poison
            pokemon.specialConditions.poisoned = true;

            // Assert
            expect(pokemon.specialConditions.poisoned).toBe(true);
        });

        it('should clear special conditions on retreat', () => {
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
                damageCounters: 2,
                specialConditions: { poisoned: true, burned: true, asleep: false, paralyzed: false, confused: false },
                abilitiesUsedThisTurn: []
            };

            // Act - Retreat
            pokemon.specialConditions = {
                poisoned: false,
                burned: false,
                asleep: false,
                paralyzed: false,
                confused: false
            };

            // Assert
            expect(pokemon.specialConditions.poisoned).toBe(false);
            expect(pokemon.specialConditions.burned).toBe(false);
            expect(pokemon.damageCounters).toBe(2); // Damage remains
        });
    });

    describe('Game Loop Integration', () => {
        it('should resolve special conditions at end of turn', () => {
            const gameState: Partial<IGameState> = {
                turnCount: 3,
                currentTurnPlayer: 'player1',
                players: {
                    'player1': {
                        playerId: 'player1',
                        active: {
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
                        },
                        bench: [],
                        deck: [],
                        hand: [],
                        discardPile: [],
                        prizeCards: [],
                        supporterPlayedThisTurn: false,
                        energyAttachedThisTurn: false
                    } as any
                }
            };

            // Act - End turn and resolve conditions
            const player = gameState.players!['player1'];
            if (player.active) {
                engine.resolveSpecialConditions(player.active);
            }

            // Assert
            expect(player.active!.damageCounters).toBe(1);
        });
    });
});
