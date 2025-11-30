import { createMockDeck, shuffleDeck } from '../deck.js';

describe('Deck Functions', () => {
    describe('createMockDeck', () => {
        it('should create a deck with correct number of cards', () => {
            const deck = createMockDeck();

            // 12 Pokemon + 20 Energy + 18 Trainers = 50 cards
            expect(deck.length).toBe(50);
        });

        it('should create deck with Pokemon cards', () => {
            const deck = createMockDeck();
            const pokemonCards = deck.filter(c => c.type === 'POKEMON');

            expect(pokemonCards.length).toBe(12);
            expect(pokemonCards[0].name).toBe('Charmander');
            expect(pokemonCards[0].hp).toBe(20);
        });

        it('should create deck with Energy cards', () => {
            const deck = createMockDeck();
            const energyCards = deck.filter(c => c.type === 'ENERGY');

            expect(energyCards.length).toBe(20);
            expect(energyCards[0].name).toBe('Fire Energy');
        });

        it('should create deck with Trainer cards', () => {
            const deck = createMockDeck();
            const trainerCards = deck.filter(c => c.type === 'TRAINER');

            expect(trainerCards.length).toBe(18);
            expect(trainerCards[0].name).toBe('Professor Oak');
        });

        it('should assign unique IDs to each card', () => {
            const deck = createMockDeck();
            const ids = deck.map(c => c.id);
            const uniqueIds = new Set(ids);

            expect(uniqueIds.size).toBe(deck.length);
        });
    });

    describe('shuffleDeck', () => {
        it('should return a deck with same length', () => {
            const originalDeck = createMockDeck();
            const shuffled = shuffleDeck(originalDeck);

            expect(shuffled.length).toBe(originalDeck.length);
        });

        it('should not modify original deck', () => {
            const originalDeck = createMockDeck();
            const originalFirstCard = originalDeck[0];

            shuffleDeck(originalDeck);

            expect(originalDeck[0]).toBe(originalFirstCard);
        });

        it('should contain all original cards', () => {
            const originalDeck = createMockDeck();
            const originalIds = originalDeck.map(c => c.id).sort();

            const shuffled = shuffleDeck(originalDeck);
            const shuffledIds = shuffled.map(c => c.id).sort();

            expect(shuffledIds).toEqual(originalIds);
        });

        it('should likely change card order (probabilistic)', () => {
            const originalDeck = createMockDeck();
            const shuffled = shuffleDeck(originalDeck);

            // Check if at least some cards changed position
            let differentPositions = 0;
            for (let i = 0; i < originalDeck.length; i++) {
                if (originalDeck[i].id !== shuffled[i].id) {
                    differentPositions++;
                }
            }

            // With 50 cards, it's extremely unlikely that shuffle doesn't change any positions
            expect(differentPositions).toBeGreaterThan(0);
        });
    });
});
