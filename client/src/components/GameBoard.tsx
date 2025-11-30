import React, { useState } from 'react';
import { DndContext, useDroppable } from '@dnd-kit/core';
import type { DragEndEvent } from '@dnd-kit/core';
import type { IPlayerBoard } from '../types';
import { Card } from './Card';

interface GameBoardProps {
    playerBoard: IPlayerBoard | null;
    opponentBoard: IPlayerBoard | null;
    onPlayCard?: (cardId: string, targetId: string) => void;
    onAttack?: (attackIndex: number) => void;
    onEndTurn?: () => void;
    isMyTurn?: boolean;
}

const DroppableZone: React.FC<{ id: string; children?: React.ReactNode; style?: React.CSSProperties; className?: string; onClick?: () => void }> = ({ id, children, style, className, onClick }) => {
    const { setNodeRef, isOver } = useDroppable({ id });

    return (
        <div
            ref={setNodeRef}
            className={className}
            onClick={onClick}
            style={{
                ...style,
                backgroundColor: isOver ? 'rgba(0, 255, 0, 0.2)' : style?.backgroundColor || undefined,
                transition: 'background-color 0.2s',
                cursor: onClick ? 'pointer' : undefined
            }}
        >
            {children}
        </div>
    );
};

export const GameBoard: React.FC<GameBoardProps> = ({ playerBoard, opponentBoard, onPlayCard, onAttack, onEndTurn, isMyTurn }) => {
    const [selectedCardId, setSelectedCardId] = useState<string | null>(null);

    if (!playerBoard || !opponentBoard) {
        return <div>Loading Game State...</div>;
    }

    const handleDragEnd = (event: DragEndEvent) => {
        const { active, over } = event;
        if (over && onPlayCard) {
            onPlayCard(active.id as string, over.id as string);
        }
    };

    const handleCardClick = (cardId: string) => {
        setSelectedCardId(cardId);
    };

    const handleZoneClick = (targetId: string) => {
        if (selectedCardId && onPlayCard) {
            onPlayCard(selectedCardId, targetId);
            setSelectedCardId(null);
        }
    };

    return (
        <DndContext onDragEnd={handleDragEnd}>
            <div className="game-board">
                {/* Opponent Area (Top) */}
                <div className="opponent-area">
                    <h3>Opponent</h3>
                    <div className="bench">
                        {opponentBoard.bench.map((pokemon, idx) => (
                            <div key={`opp-bench-${idx}`} className="bench-zone">
                                {pokemon && <Card card={pokemon.pokemon} id={`opp-bench-card-${idx}`} />}
                            </div>
                        ))}
                    </div>
                    <div className="active-zone" style={{ marginTop: '20px' }}>
                        {opponentBoard.active && <Card card={opponentBoard.active.pokemon} id="opp-active-card" />}
                    </div>
                </div>

                {/* Player Area (Bottom) */}
                <div className="player-area">
                    <h3>You</h3>

                    {/* Active Spot */}
                    <DroppableZone
                        id="player-active"
                        className="active-zone"
                        style={{ marginBottom: '20px' }}
                        onClick={() => handleZoneClick('player-active')}
                    >
                        {playerBoard.active ? (
                            <div style={{ position: 'relative' }}>
                                <Card card={playerBoard.active.pokemon} id="player-active-card" />
                                {isMyTurn && (
                                    <div style={{ position: 'absolute', top: '100%', left: '50%', transform: 'translateX(-50%)', width: '150px', zIndex: 10 }}>
                                        {playerBoard.active.pokemon.attacks.map((attack, idx) => (
                                            <button
                                                key={idx}
                                                onClick={() => onAttack && onAttack(idx)}
                                                style={{ display: 'block', width: '100%', margin: '2px 0', fontSize: '10px', cursor: 'pointer' }}
                                            >
                                                {attack.name} ({attack.damage})
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>
                        ) : 'Active'}
                    </DroppableZone>

                    {isMyTurn && (
                        <button
                            onClick={onEndTurn}
                            style={{ position: 'absolute', right: '20px', top: '50%', padding: '10px', backgroundColor: 'red', color: 'white', border: 'none', borderRadius: '5px', cursor: 'pointer' }}
                        >
                            End Turn
                        </button>
                    )}

                    {/* Bench */}
                    <div className="bench">
                        {playerBoard.bench.map((pokemon, idx) => (
                            <DroppableZone
                                key={`bench-${idx}`}
                                id={`player-bench-${idx}`}
                                className="bench-zone"
                                onClick={() => handleZoneClick(`player-bench-${idx}`)}
                            >
                                {pokemon ? <Card card={pokemon.pokemon} id={`player-bench-card-${idx}`} /> : 'Bench'}
                            </DroppableZone>
                        ))}
                    </div>

                    {/* Hand */}
                    <div className="hand">
                        {playerBoard.hand.map((card) => (
                            <div
                                key={card.id}
                                onClick={() => handleCardClick(card.id)}
                                style={{
                                    border: selectedCardId === card.id ? '3px solid yellow' : 'none',
                                    cursor: 'pointer'
                                }}
                            >
                                <Card
                                    card={card}
                                    id={card.id}
                                    isDraggable={true}
                                />
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </DndContext>
    );
};
