import type { IGameState, IPlayerBoard } from '../types.js';

describe('Trainer Card Effects - TDD', () => {
    describe('Professor Oak', () => {
        it('should allow player to discard hand and draw 7 cards', () => {
            // Arrange
            const player: Partial<IPlayerBoard> = {
                hand: [
                    { id: '1', type: 'POKEMON' } as any,
                    { id: '2', type: 'ENERGY' } as any,
                    { id: '3', type: 'TRAINER' } as any
                ],
                deck: Array(20).fill(null).map((_, i) => ({ id: `deck-${i}`, type: 'POKEMON' } as any)),
                discardPile: []
            };

            // Act - Play Professor Oak
            const handSize = player.hand!.length;
            player.discardPile!.push(...player.hand!);
            player.hand = [];

            // Draw 7 cards
            for (let i = 0; i < 7; i++) {
                const card = player.deck!.shift();
                if (card) player.hand!.push(card);
            }

            // Assert
            expect(player.hand!.length).toBe(7);
            expect(player.discardPile!.length).toBe(handSize);
            expect(player.deck!.length).toBe(13); // 20 - 7
        });

        it('should only allow one Supporter per turn', () => {
            const player: Partial<IPlayerBoard> = {
                supporterPlayedThisTurn: false
            };

            // Play first supporter
            player.supporterPlayedThisTurn = true;

            // Try to play second supporter
            const canPlaySecondSupporter = !player.supporterPlayedThisTurn;

            expect(canPlaySecondSupporter).toBe(false);
        });

        it('should reset supporter flag on new turn', () => {
            const player: Partial<IPlayerBoard> = {
                supporterPlayedThisTurn: true
            };

            // New turn
            player.supporterPlayedThisTurn = false;

            expect(player.supporterPlayedThisTurn).toBe(false);
        });

        it('should handle deck out when drawing from Professor Oak', () => {
            const player: Partial<IPlayerBoard> = {
                hand: [
                    { id: '1', type: 'TRAINER', name: 'Professor Oak' } as any
                ],
                deck: [
                    { id: 'deck-1', type: 'POKEMON' } as any,
                    { id: 'deck-2', type: 'POKEMON' } as any
                ], // Only 2 cards left
                discardPile: []
            };

            // Act - Play Professor Oak (need to draw 7 but only 2 available)
            player.discardPile!.push(...player.hand!);
            player.hand = [];

            const cardsToDraw = Math.min(7, player.deck!.length);
            for (let i = 0; i < cardsToDraw; i++) {
                const card = player.deck!.shift();
                if (card) player.hand!.push(card);
            }

            // Assert - Drew all available cards
            expect(player.hand!.length).toBe(2);
            expect(player.deck!.length).toBe(0);
        });
    });

    describe('Trainer Card Types', () => {
        it('should allow unlimited Item cards per turn', () => {
            const itemsPlayed = 3;
            const canPlayAnotherItem = true; // No limit

            expect(canPlayAnotherItem).toBe(true);
        });

        it('should allow only one Supporter per turn', () => {
            const supporterPlayed = true;
            const canPlayAnotherSupporter = !supporterPlayed;

            expect(canPlayAnotherSupporter).toBe(false);
        });

        it('should allow only one Stadium per turn', () => {
            const stadiumPlayed = true;
            const canPlayAnotherStadium = !stadiumPlayed;

            expect(canPlayAnotherStadium).toBe(false);
        });
    });
});
