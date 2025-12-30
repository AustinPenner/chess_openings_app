import { useState, useCallback } from 'react';
import { Board } from './Board';
import type { Card, SimpleReviewResult } from '../types';
import { uciToSan, formatPgnUpToMove, getMoveLabel } from '../lib/chess-utils';
import { Chess } from 'chess.js';

interface CardReviewProps {
  card: Card;
  position: string;
  expectedMove: string;
  onReview: (result: SimpleReviewResult) => void;
  intervals: { again: string; hard: string; good: string; easy: string } | null;
}

type ReviewPhase = 'question' | 'correct' | 'incorrect';

export function CardReview({ card, position, expectedMove, onReview, intervals }: CardReviewProps) {
  const [phase, setPhase] = useState<ReviewPhase>('question');
  const [showHint, setShowHint] = useState(false);

  const handleMove = useCallback((move: { from: string; to: string; promotion?: string }): boolean => {
    const userUci = move.from + move.to + (move.promotion || '');
    const isCorrect = userUci === expectedMove;
    
    setPhase(isCorrect ? 'correct' : 'incorrect');
    
    return true; // Allow the move to show on board
  }, [expectedMove]);

  const handleReveal = () => {
    setPhase('incorrect');
  };

  const handleReview = (result: SimpleReviewResult) => {
    setPhase('question');
    setShowHint(false);
    onReview(result);
  };

  const handleHint = () => {
    setShowHint(true);
  };

  // Calculate the correct answer display
  const correctSan = uciToSan(position, expectedMove);
  const moveLabel = getMoveLabel(card.moveIndex);
  const previousMoves = formatPgnUpToMove(card.pgn, card.uci, card.moveIndex);

  // For showing the position after correct move
  const positionAfterCorrect = (() => {
    try {
      const chess = new Chess(position);
      chess.move({
        from: expectedMove.slice(0, 2),
        to: expectedMove.slice(2, 4),
        promotion: expectedMove.length > 4 ? expectedMove[4] : undefined
      });
      return chess.fen();
    } catch {
      return position;
    }
  })();

  // Get hint square (the piece that should move)
  const hintSquare = showHint ? expectedMove.slice(0, 2) : undefined;

  return (
    <div className="card-review">
      <div className="card-header">
        <span className="eco-badge">{card.eco}</span>
        <h2 className="opening-name">{card.name}</h2>
      </div>

      <div className="moves-context">
        {previousMoves && (
          <p className="previous-moves">{previousMoves}</p>
        )}
        <p className="move-prompt">
          {phase === 'question' && (
            <>What is <strong>{moveLabel}</strong> ?</>
          )}
          {phase === 'correct' && (
            <span className="correct">✓ Correct! {moveLabel} {correctSan}</span>
          )}
          {phase === 'incorrect' && (
            <span className="incorrect">✗ The move was {moveLabel} {correctSan}</span>
          )}
        </p>
      </div>

      <div className="board-section">
        <Board
          position={phase === 'correct' ? positionAfterCorrect : position}
          orientation={card.studyAs}
          onMove={phase === 'question' ? handleMove : undefined}
          interactive={phase === 'question'}
          lastMove={phase !== 'question' ? {
            from: expectedMove.slice(0, 2),
            to: expectedMove.slice(2, 4)
          } : undefined}
          showHint={hintSquare}
        />
      </div>

      <div className="controls">
        {phase === 'question' && (
          <div className="question-controls">
            <button onClick={handleHint} className="btn btn-hint" disabled={showHint}>
              💡 Hint
            </button>
            <button onClick={handleReveal} className="btn btn-reveal">
              Show Answer
            </button>
          </div>
        )}

        {phase !== 'question' && intervals && (
          <div className="review-controls">
            <p className="review-prompt">How well did you know this?</p>
            <div className="review-buttons">
              <button 
                onClick={() => handleReview('again')} 
                className="btn btn-again"
              >
                <span className="btn-label">Again</span>
                <span className="btn-interval">{intervals.again}</span>
              </button>
              <button 
                onClick={() => handleReview('hard')} 
                className="btn btn-hard"
              >
                <span className="btn-label">Hard</span>
                <span className="btn-interval">{intervals.hard}</span>
              </button>
              <button 
                onClick={() => handleReview('good')} 
                className="btn btn-good"
              >
                <span className="btn-label">Good</span>
                <span className="btn-interval">{intervals.good}</span>
              </button>
              <button 
                onClick={() => handleReview('easy')} 
                className="btn btn-easy"
              >
                <span className="btn-label">Easy</span>
                <span className="btn-interval">{intervals.easy}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

