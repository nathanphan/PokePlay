import type { ICard } from "../../shared/types.js";
import { v4 as uuidv4 } from 'uuid';

export const createMockDeck = (): ICard[] => {
    const deck: ICard[] = [];

    // 1. Add Pokemon (20)
    for (let i = 0; i < 12; i++) {
        deck.push({
            id: uuidv4(),
            cardId: 'base1-46',
            name: 'Charmander',
            type: 'POKEMON',
            imageUrl: 'https://placehold.co/200x280/orange/white?text=Charmander',
            stage: 'BASIC',
            hp: 20,
            types: ['FIRE'],
            attacks: [
                { name: 'Scratch', cost: { COLORLESS: 1 }, damage: 10, text: '.' },
                { name: 'Ember', cost: { FIRE: 1, COLORLESS: 1 }, damage: 30, text: 'Discard 1 Fire Energy.' }
            ],
            retreatCost: 1,
            weakness: { type: 'WATER', value: 2 }
        });
    }

    // 2. Add Energy (20)
    for (let i = 0; i < 20; i++) {
        deck.push({
            id: uuidv4(),
            cardId: 'base1-98',
            name: 'Fire Energy',
            type: 'ENERGY',
            imageUrl: 'https://placehold.co/200x280/orange/white?text=Fire+Energy',
            energyType: 'FIRE',
            isSpecial: false,
            providedEnergy: { FIRE: 1 }
        });
    }

    // 3. Add Trainers (20)
    for (let i = 0; i < 18; i++) {
        deck.push({
            id: uuidv4(),
            cardId: 'base1-88',
            name: 'Professor Oak',
            type: 'TRAINER',
            imageUrl: 'https://placehold.co/200x280/blue/white?text=Professor+Oak',
            trainerType: 'SUPPORTER',
            effectId: 'draw_7'
        });
    }

    return deck;
};

export const shuffleDeck = (deck: ICard[]): ICard[] => {
    const newDeck = [...deck];
    for (let i = newDeck.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const temp = newDeck[i];
        const swap = newDeck[j];
        if (temp && swap) {
            newDeck[i] = swap;
            newDeck[j] = temp;
        }
    }
    return newDeck;
};
