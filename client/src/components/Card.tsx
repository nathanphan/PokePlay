import React from 'react';
import { useDraggable } from '@dnd-kit/core';
import type { ICard } from '../types';

interface CardProps {
    card: ICard;
    id: string; // Unique ID for dnd
    isDraggable?: boolean;
}

export const Card: React.FC<CardProps> = ({ card, id, isDraggable = false }) => {
    const { attributes, listeners, setNodeRef, transform } = useDraggable({
        id: id,
        data: { card },
        disabled: !isDraggable,
    });

    const style = transform ? {
        transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`,
        zIndex: 1000,
    } : undefined;

    const cardClass = `card ${card.type.toLowerCase()}`;

    return (
        <div
            ref={setNodeRef}
            className="card-container"
            style={style}
            {...listeners}
            {...attributes}
        >
            <div className={cardClass}>
                <div className="card-name">{card.name}</div>
                {card.type === 'POKEMON' && <div className="card-hp">{card.hp} HP</div>}
                <div className="card-image"></div>
                <div className="card-type">{card.type}</div>
            </div>
        </div>
    );
};
