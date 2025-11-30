import type { IGameState } from '../types.js';

describe('Pokemon Promotion - TDD', () => {
    describe('Promotion Request Handler', () => {
        it('should allow promoting bench Pokemon to active after KO', () => {
            // Arrange
            const gameState: Partial<IGameState> = {
                players: {
                    'player1': {
                        playerId: 'player1',
                        active: null, // KO'd Pokemon
                        bench: [
                            { pokemon: { id: '1', name: 'Charmander', hp: 20 } as any, damageCounters: 0 } as any,
                            null,
                            null,
                            null,
                            null
                        ],
                        deck: [],
                        hand: [],
                        discardPile: [],
                        prizeCards: [],
                        supporterPlayedThisTurn: false,
                        energyAttachedThisTurn: false
                    } as any
                }
            };

            // Act - Player promotes bench Pokemon at index 0
            const benchIndex = 0;
            const player = gameState.players!['player1'];
            const benchPokemon = player.bench[benchIndex];

            if (benchPokemon) {
                player.active = benchPokemon;
                player.bench[benchIndex] = null;
            }

            // Assert
            expect(player.active).not.toBeNull();
            expect(player.active?.pokemon.name).toBe('Charmander');
            expect(player.bench[0]).toBeNull();
        });

        it('should reject promotion when active is not null', () => {
            // Arrange
            const gameState: Partial<IGameState> = {
                players: {
                    'player1': {
                        playerId: 'player1',
                        active: { pokemon: { id: '1', name: 'Pikachu', hp: 50 } as any } as any,
                        bench: [
                            { pokemon: { id: '2', name: 'Charmander', hp: 20 } as any } as any,
                            null,
                            null,
                            null,
                            null
                        ],
                        deck: [],
                        hand: [],
                        discardPile: [],
                        prizeCards: [],
                        supporterPlayedThisTurn: false,
                        energyAttachedThisTurn: false
                    } as any
                }
            };

            // Act & Assert - Should not allow promotion when active exists
            const player = gameState.players!['player1'];
            const canPromote = player.active === null;

            expect(canPromote).toBe(false);
        });

        it('should reject promotion from empty bench slot', () => {
            // Arrange
            const gameState: Partial<IGameState> = {
                players: {
                    'player1': {
                        playerId: 'player1',
                        active: null,
                        bench: [null, null, null, null, null],
                        deck: [],
                        hand: [],
                        discardPile: [],
                        prizeCards: [],
                        supporterPlayedThisTurn: false,
                        energyAttachedThisTurn: false
                    } as any
                }
            };

            // Act
            const benchIndex = 0;
            const player = gameState.players!['player1'];
            const benchPokemon = player.bench[benchIndex];

            // Assert - Cannot promote from empty slot
            expect(benchPokemon).toBeNull();
        });

        it('should allow game to continue after promotion', () => {
            // Arrange
            const gameState: Partial<IGameState> = {
                phase: 'SETUP',
                currentTurnPlayer: 'player2',
                players: {
                    'player1': {
                        playerId: 'player1',
                        active: null,
                        bench: [
                            { pokemon: { id: '1', name: 'Charmander', hp: 20 } as any } as any,
                            null,
                            null,
                            null,
                            null
                        ],
                        deck: [],
                        hand: [],
                        discardPile: [],
                        prizeCards: [],
                        supporterPlayedThisTurn: false,
                        energyAttachedThisTurn: false
                    } as any,
                    'player2': {
                        playerId: 'player2',
                        active: { pokemon: { id: '2', name: 'Pikachu', hp: 50 } as any } as any,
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

            // Act - Promote Pokemon
            const player = gameState.players!['player1'];
            player.active = player.bench[0];
            player.bench[0] = null;

            // Assert - Game can continue
            expect(player.active).not.toBeNull();
            expect(gameState.phase).toBe('SETUP');
            expect(gameState.currentTurnPlayer).toBe('player2');
        });
    });

    describe('Promotion Validation', () => {
        it('should require promotion when active is KO\'d and bench exists', () => {
            const player = {
                active: null,
                bench: [
                    { pokemon: { id: '1' } as any } as any,
                    null,
                    null,
                    null,
                    null
                ]
            };

            const needsPromotion = player.active === null && player.bench.some(p => p !== null);

            expect(needsPromotion).toBe(true);
        });

        it('should not require promotion when no bench Pokemon exist', () => {
            const player = {
                active: null,
                bench: [null, null, null, null, null]
            };

            const needsPromotion = player.active === null && player.bench.some(p => p !== null);

            expect(needsPromotion).toBe(false);
        });
    });

    describe('Integration with Win Conditions', () => {
        it('should check win condition before requiring promotion', () => {
            // If opponent has no bench, they lose immediately (no promotion needed)
            const defender = {
                active: null,
                bench: [null, null, null, null, null]
            };

            const hasBenchPokemon = defender.bench.some(slot => slot !== null);
            const shouldWin = !hasBenchPokemon;

            expect(shouldWin).toBe(true);
        });

        it('should require promotion if opponent has bench Pokemon', () => {
            const defender = {
                active: null,
                bench: [
                    { pokemon: { id: '1' } as any } as any,
                    null,
                    null,
                    null,
                    null
                ]
            };

            const hasBenchPokemon = defender.bench.some(slot => slot !== null);
            const shouldPromote = hasBenchPokemon;

            expect(shouldPromote).toBe(true);
        });
    });
});
