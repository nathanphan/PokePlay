import { Server, Socket } from "socket.io";
import { createServer } from "http";
import type { IGameState, IPlayerBoard, ICard, EnergyType } from './types.js';
import { PokemonBattleEngine } from './engine.js';
import { createMockDeck, shuffleDeck } from "./deck.js";
import { v4 as uuidv4 } from 'uuid';

const httpServer = createServer();
const io = new Server(httpServer, {
    cors: {
        origin: "*",
    },
});

const games: Record<string, IGameState> = {};
// Map socket ID to game ID
const socketGameMap: Record<string, string> = {};

const engine = new PokemonBattleEngine();

io.on("connection", (socket) => {
    console.log("Client connected:", socket.id);

    socket.on("JOIN_GAME", (deckId: string) => {
        console.log(`Player ${socket.id} joining...`);

        // Simple matchmaking: Find a game with 1 player, or create new
        let gameId = Object.keys(games).find(id => {
            const g = games[id];
            return g && Object.keys(g.players).length < 2;
        });

        if (!gameId) {
            gameId = uuidv4();
            games[gameId] = {
                id: gameId,
                players: {},
                turnOrder: [],
                currentTurnPlayer: '',
                phase: 'WAITING_FOR_OPPONENT',
                turnCount: 0,
                winner: null
            };
            console.log(`Created new game ${gameId}`);
        }

        const game = games[gameId];
        if (!game) return;

        // Create Player Board
        const deck = shuffleDeck(createMockDeck());
        const hand = deck.splice(0, 7);
        const prizes = deck.splice(0, 1);

        const playerBoard: IPlayerBoard = {
            playerId: socket.id,
            active: null,
            bench: [null, null, null, null, null],
            deck: deck,
            hand: hand,
            discardPile: [],
            prizeCards: prizes,
            supporterPlayedThisTurn: false,
            energyAttachedThisTurn: false
        };

        game.players[socket.id] = playerBoard;
        game.turnOrder.push(socket.id);
        socketGameMap[socket.id] = gameId;

        socket.join(gameId);
        console.log(`Player ${socket.id} joined game ${gameId}. Total players: ${Object.keys(game.players).length}`);

        // Check if game is ready to start
        if (game && Object.keys(game.players).length === 2) {
            game.phase = 'SETUP';
            game.currentTurnPlayer = game.turnOrder[0] || ''; // Player 1 starts
            io.to(gameId).emit("GAME_STATE_UPDATE", game);
            console.log(`Game ${gameId} starting SETUP phase. Emitting to room ${gameId}`);
        } else if (game) {
            socket.emit("GAME_STATE_UPDATE", game); // Send wait state
            console.log(`Player ${socket.id} waiting for opponent in game ${gameId}`);
        }
    });

    socket.on("PLAY_CARD", ({ cardId, targetId }: { cardId: string, targetId: string }) => {
        const gameId = socketGameMap[socket.id];
        if (!gameId || !games[gameId]) return;

        const game = games[gameId];
        const player = game.players[socket.id];

        if (!player) return;

        // Basic validation
        if (game.currentTurnPlayer !== socket.id) {
            console.log(`Player ${socket.id} tried to play out of turn`);
            return;
        }

        const cardIndex = player.hand.findIndex(c => c.id === cardId);
        if (cardIndex === -1) {
            console.log(`Card ${cardId} not found in hand`);
            return;
        }

        const card = player.hand[cardIndex];
        if (!card) return;

        console.log(`Player ${socket.id} playing ${card.name} to ${targetId}`);

        // Logic for playing Pokemon to Bench/Active
        if (card.type === 'POKEMON') {
            if (targetId === 'player-active' && !player.active) {
                // Play to Active
                player.active = {
                    pokemon: card as any, // Cast for prototype
                    attachedEnergy: [],
                    attachedTools: [],
                    underneath: [],
                    damageCounters: 0,
                    specialConditions: { poisoned: false, burned: false, asleep: false, paralyzed: false, confused: false },
                    abilitiesUsedThisTurn: []
                };
                player.hand.splice(cardIndex, 1);
            } else if (targetId.startsWith('player-bench-')) {
                // Play to Bench
                const parts = targetId.split('-');
                const benchIndexStr = parts[2];
                if (benchIndexStr) {
                    const benchIndex = parseInt(benchIndexStr);
                    if (!player.bench[benchIndex]) {
                        player.bench[benchIndex] = {
                            pokemon: card as any,
                            attachedEnergy: [],
                            attachedTools: [],
                            underneath: [],
                            damageCounters: 0,
                            specialConditions: { poisoned: false, burned: false, asleep: false, paralyzed: false, confused: false },
                            abilitiesUsedThisTurn: []
                        };
                        player.hand.splice(cardIndex, 1);
                    }
                }
            }
        }

        // Emit update
        io.to(gameId).emit("GAME_STATE_UPDATE", game);
    });

    socket.on("ATTACH_ENERGY", ({ cardId, targetId }: { cardId: string, targetId: string }) => {
        const gameId = socketGameMap[socket.id];
        if (!gameId || !games[gameId]) return;

        const game = games[gameId];
        if (game.currentTurnPlayer !== socket.id) return;

        const player = game.players[socket.id];
        if (!player) return;

        if (player.energyAttachedThisTurn) {
            console.log(`Player ${socket.id} already attached energy this turn`);
            return;
        }

        const cardIndex = player.hand.findIndex((c: ICard) => c.id === cardId);
        if (cardIndex === -1) return;

        const card = player.hand[cardIndex];
        if (!card) return;

        if (card.type !== 'ENERGY') {
            console.log(`Card ${cardId} is not energy`);
            return;
        }

        // Attach to Active
        if (targetId === 'player-active' && player.active) {
            player.active.attachedEnergy.push(card as any);
            player.hand.splice(cardIndex, 1);
            player.energyAttachedThisTurn = true;
        }
        // Attach to Bench
        else if (targetId.startsWith('player-bench-')) {
            const parts = targetId.split('-');
            const benchIndexStr = parts[2];
            if (benchIndexStr) {
                const benchIndex = parseInt(benchIndexStr);
                if (player.bench[benchIndex]) {
                    player.bench[benchIndex]!.attachedEnergy.push(card as any);
                    player.hand.splice(cardIndex, 1);
                    player.energyAttachedThisTurn = true;
                }
            }
        }

        io.to(gameId).emit("GAME_STATE_UPDATE", game);
    });

    socket.on("END_TURN", () => {
        const gameId = socketGameMap[socket.id];
        if (!gameId || !games[gameId]) return;

        const game = games[gameId];
        if (game.currentTurnPlayer !== socket.id) return;

        // Switch turn
        const currentIndex = game.turnOrder.indexOf(socket.id);
        const nextIndex = (currentIndex + 1) % game.turnOrder.length;
        game.currentTurnPlayer = game.turnOrder[nextIndex] || '';
        game.turnCount++;

        // Reset turn-based flags for the new player
        const nextPlayerId = game.currentTurnPlayer;
        const nextPlayer = game.players[nextPlayerId];
        if (nextPlayer) {
            nextPlayer.energyAttachedThisTurn = false;
            nextPlayer.supporterPlayedThisTurn = false;
            // Draw a card for turn
            if (nextPlayer.deck.length > 0) {
                const card = nextPlayer.deck.shift();
                if (card) nextPlayer.hand.push(card);
            } else {
                // Deck out - player loses
                const winnerId = game.turnOrder.find(id => id !== nextPlayerId);
                if (winnerId) {
                    game.winner = winnerId;
                    game.phase = 'FINISHED' as any;
                    console.log(`${nextPlayerId} lost - deck out! ${winnerId} wins!`);
                }
            }
        }

        io.to(gameId).emit("GAME_STATE_UPDATE", game);
    });

    socket.on("ATTACK", ({ attackIndex }: { attackIndex: number }) => {
        const gameId = socketGameMap[socket.id];
        if (!gameId || !games[gameId]) return;

        const game = games[gameId];
        if (game.currentTurnPlayer !== socket.id) return;

        const attackerId = socket.id;
        const defenderId = game.turnOrder.find(id => id !== attackerId);
        if (!defenderId) return;

        const attacker = game.players[attackerId];
        const defender = game.players[defenderId];

        if (!attacker?.active || !defender?.active) return;

        // Rule: Player 1 cannot attack on the first turn
        if (game.turnCount === 0) {
            console.log(`Player ${socket.id} cannot attack on the first turn`);
            return;
        }

        const engine = new PokemonBattleEngine();

        // Validate Attack
        try {
            if (!engine.canAttack(attacker.active, attackIndex)) {
                console.log(`Not enough energy to attack`);
                return;
            }
        } catch (e) {
            console.log(`Error checking attack cost: ${e}`);
            return;
        }

        const attack = attacker.active.pokemon.attacks[attackIndex];
        if (!attack) return;

        console.log(`${attacker.active.pokemon.name} used ${attack.name}!`);

        // Apply damage
        const damage = engine.applyDamage(attacker.active, attackIndex, defender.active);
        defender.active.damageCounters += (damage / 10);
        console.log(`Dealt ${damage} damage. New counters: ${defender.active.damageCounters}`);

        // Check KO
        if (defender.active.damageCounters * 10 >= defender.active.pokemon.hp) {
            console.log(`${defender.active.pokemon.name} was KO'd!`);
            defender.discardPile.push(defender.active.pokemon); // Simplified discard
            defender.active = null;

            // Take Prize
            if (attacker.prizeCards.length > 0) {
                const prize = attacker.prizeCards.shift();
                if (prize) attacker.hand.push(prize);
            }

            // Check Win Condition 1: All prizes taken
            if (attacker.prizeCards.length === 0) {
                game.winner = attackerId;
                game.phase = 'FINISHED' as any;
                console.log(`${attackerId} wins - all prizes taken!`);
            }

            // Check Win Condition 2: Opponent has no Pokemon left
            const hasBenchPokemon = defender.bench.some(slot => slot !== null);
            if (!hasBenchPokemon) {
                game.winner = attackerId;
                game.phase = 'FINISHED' as any;
                console.log(`${attackerId} wins - opponent has no Pokemon left!`);
            }
            // If opponent has bench Pokemon, they need to promote one
            // For now, the game will continue with null active (promotion needed)
        }

        // End turn after attack
        const currentIndex = game.turnOrder.indexOf(socket.id);
        const nextIndex = (currentIndex + 1) % game.turnOrder.length;
        game.currentTurnPlayer = game.turnOrder[nextIndex] || '';
        game.turnCount++;

        // Reset flags for next player
        const nextPlayer = game.players[game.currentTurnPlayer];
        if (nextPlayer) {
            nextPlayer.energyAttachedThisTurn = false;
            nextPlayer.supporterPlayedThisTurn = false;
            if (nextPlayer.deck.length > 0) {
                const card = nextPlayer.deck.shift();
                if (card) nextPlayer.hand.push(card);
            } else {
                // Deck out - player loses
                const winnerId = game.turnOrder.find(id => id !== game.currentTurnPlayer);
                if (winnerId) {
                    game.winner = winnerId;
                    game.phase = 'FINISHED' as any;
                    console.log(`${game.currentTurnPlayer} lost - deck out! ${winnerId} wins!`);
                }
            }
        }

        io.to(gameId).emit("GAME_STATE_UPDATE", game);
    });

    socket.on("PROMOTE_POKEMON", ({ benchIndex }: { benchIndex: number }) => {
        const gameId = socketGameMap[socket.id];
        if (!gameId || !games[gameId]) return;

        const game = games[gameId];
        const player = game.players[socket.id];

        if (!player) return;

        // Validate: Can only promote when active is null
        if (player.active !== null) {
            console.log(`Player ${socket.id} tried to promote but already has active Pokemon`);
            return;
        }

        // Validate: Bench index is valid
        if (benchIndex < 0 || benchIndex >= player.bench.length) {
            console.log(`Invalid bench index: ${benchIndex}`);
            return;
        }

        const benchPokemon = player.bench[benchIndex];
        if (!benchPokemon) {
            console.log(`No Pokemon at bench index ${benchIndex}`);
            return;
        }

        // Promote bench Pokemon to active
        player.active = benchPokemon;
        player.bench[benchIndex] = null;

        console.log(`Player ${socket.id} promoted ${benchPokemon.pokemon.name} to active`);

        io.to(gameId).emit("GAME_STATE_UPDATE", game);
    });

    socket.on("disconnect", () => {
        console.log("Client disconnected:", socket.id);
        const gameId = socketGameMap[socket.id];
        if (gameId && games[gameId]) {
            // Handle disconnect (win for other player?)
            delete games[gameId]; // Simple cleanup for now
        }
    });
});

const PORT = 3000;
httpServer.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
