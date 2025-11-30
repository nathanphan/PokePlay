import { useEffect, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { GameBoard } from './components/GameBoard';
import type { IGameState } from './types';
import './App.css';

const socket: Socket = io('http://localhost:3000');

function App() {
  const [gameState, setGameState] = useState<IGameState | null>(null);
  const [isConnected, setIsConnected] = useState(socket.connected);
  const [playerId, setPlayerId] = useState<string>('');

  useEffect(() => {
    function onConnect() {
      setIsConnected(true);
      setPlayerId(socket.id || '');
    }

    function onDisconnect() {
      setIsConnected(false);
    }

    function onGameStateUpdate(newState: IGameState) {
      console.log('Game State Update:', newState);
      setGameState(newState);
    }

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('GAME_STATE_UPDATE', onGameStateUpdate);

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('GAME_STATE_UPDATE', onGameStateUpdate);
    };
  }, []);

  const handleJoinGame = () => {
    socket.emit('JOIN_GAME', 'starter-deck-1');
  };

  const handlePlayCard = (cardId: string, targetId: string) => {
    console.log(`Playing card ${cardId} to ${targetId}`);
    // Emit event to server
    socket.emit('PLAY_CARD', { cardId, targetId });
  };

  const handleAttack = (attackIndex: number) => {
    socket.emit('ATTACK', { attackIndex });
  };

  const handleEndTurn = () => {
    socket.emit('END_TURN');
  };

  const handlePromote = (benchIndex: number) => {
    console.log(`Promoting Pokemon from bench index ${benchIndex}`);
    socket.emit('PROMOTE_POKEMON', { benchIndex });
  };

  if (!isConnected) {
    return <div>Connecting to server...</div>;
  }

  if (!gameState) {
    return (
      <div className="lobby">
        <h1>Pokemon TCG Multiplayer</h1>
        <button onClick={handleJoinGame}>Find Match</button>
      </div>
    );
  }

  const playerBoard = gameState.players[playerId] || null;
  const opponentId = Object.keys(gameState.players).find(id => id !== playerId);
  const opponentBoard = opponentId ? gameState.players[opponentId] : null;
  const isMyTurn = gameState.currentTurnPlayer === playerId;

  return (
    <div className="App">
      {gameState.phase === 'WAITING_FOR_OPPONENT' && (
        <div className="waiting-overlay">Waiting for opponent...</div>
      )}
      {gameState.winner && (
        <div className="waiting-overlay">
          {gameState.winner === playerId ? 'YOU WON!' : 'YOU LOST!'}
        </div>
      )}
      {playerBoard && !playerBoard.active && gameState.phase !== 'FINISHED' && playerBoard.bench.some(p => p !== null) && (
        <div className="waiting-overlay" style={{ backgroundColor: 'rgba(0, 0, 0, 0.9)' }}>
          <h2 style={{ color: 'white' }}>Your Pokemon was knocked out!</h2>
          <p style={{ color: 'white' }}>Select a Pokemon from your bench to promote:</p>
          <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', marginTop: '20px' }}>
            {playerBoard.bench.map((pokemon, idx) => (
              pokemon ? (
                <div
                  key={idx}
                  onClick={() => handlePromote(idx)}
                  style={{
                    padding: '10px',
                    border: '2px solid yellow',
                    borderRadius: '5px',
                    cursor: 'pointer',
                    backgroundColor: '#333',
                    color: 'white'
                  }}
                >
                  <div>{pokemon.pokemon.name}</div>
                  <div>{pokemon.pokemon.hp} HP</div>
                </div>
              ) : null
            ))}
          </div>
        </div>
      )}
      <GameBoard
        playerBoard={playerBoard}
        opponentBoard={opponentBoard}
        onPlayCard={handlePlayCard}
        onAttack={handleAttack}
        onEndTurn={handleEndTurn}
        isMyTurn={isMyTurn}
      />
    </div>
  );
}

export default App;
