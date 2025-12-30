import { Chessboard } from 'react-chessboard';
import { Chess } from 'chess.js';
import { useState, useMemo } from 'react';

interface BoardProps {
  position: string; // FEN
  orientation?: 'white' | 'black';
  onMove?: (move: { from: string; to: string; promotion?: string }) => boolean;
  interactive?: boolean;
  highlightSquares?: string[];
  lastMove?: { from: string; to: string };
  showHint?: string; // Square to highlight as hint
}

export function Board({
  position,
  orientation = 'white',
  onMove,
  interactive = true,
  highlightSquares = [],
  lastMove,
  showHint
}: BoardProps) {
  const [moveFrom, setMoveFrom] = useState<string | null>(null);

  const game = useMemo(() => {
    try {
      return new Chess(position);
    } catch {
      return new Chess();
    }
  }, [position]);

  // Custom square styles
  const customSquareStyles = useMemo(() => {
    const styles: Record<string, React.CSSProperties> = {};
    
    // Highlight squares
    for (const square of highlightSquares) {
      styles[square] = {
        backgroundColor: 'rgba(255, 255, 0, 0.4)'
      };
    }
    
    // Last move highlights
    if (lastMove) {
      styles[lastMove.from] = {
        ...styles[lastMove.from],
        backgroundColor: 'rgba(155, 199, 0, 0.41)'
      };
      styles[lastMove.to] = {
        ...styles[lastMove.to],
        backgroundColor: 'rgba(155, 199, 0, 0.41)'
      };
    }
    
    // Hint highlight
    if (showHint) {
      styles[showHint] = {
        ...styles[showHint],
        backgroundColor: 'rgba(0, 150, 255, 0.5)',
        boxShadow: 'inset 0 0 0 3px rgba(0, 150, 255, 0.8)'
      };
    }
    
    // Selected square
    if (moveFrom) {
      styles[moveFrom] = {
        ...styles[moveFrom],
        backgroundColor: 'rgba(255, 255, 0, 0.4)'
      };
      
      // Show legal moves
      const moves = game.moves({ square: moveFrom as any, verbose: true });
      for (const move of moves) {
        styles[move.to] = {
          ...styles[move.to],
          background: game.get(move.to as any)
            ? 'radial-gradient(circle, transparent 60%, rgba(0,0,0,.15) 60%)'
            : 'radial-gradient(circle, rgba(0,0,0,.15) 25%, transparent 25%)',
          borderRadius: '50%'
        };
      }
    }
    
    return styles;
  }, [highlightSquares, lastMove, showHint, moveFrom, game]);

  function onSquareClick(square: string) {
    if (!interactive || !onMove) return;

    // If we have a selected piece, try to move
    if (moveFrom) {
      const move = { from: moveFrom, to: square };
      
      // Check if this is a legal move
      try {
        const testGame = new Chess(position);
        const result = testGame.move(move);
        
        if (result) {
          // Check if promotion is needed
          if (result.flags.includes('p')) {
            // For simplicity, auto-promote to queen
            const success = onMove({ ...move, promotion: 'q' });
            if (success) {
              setMoveFrom(null);
              return;
            }
          } else {
            const success = onMove(move);
            if (success) {
              setMoveFrom(null);
              return;
            }
          }
        }
      } catch {
        // Not a valid move
      }
      
      // If clicking on own piece, select it
      const piece = game.get(square as any);
      if (piece && piece.color === game.turn()) {
        setMoveFrom(square);
      } else {
        setMoveFrom(null);
      }
    } else {
      // Select piece if it's the right color
      const piece = game.get(square as any);
      if (piece && piece.color === game.turn()) {
        setMoveFrom(square);
      }
    }
  }

  function onPieceDrop(sourceSquare: string, targetSquare: string, piece: string) {
    if (!interactive || !onMove) return false;

    const move = { from: sourceSquare, to: targetSquare };
    
    // Check for promotion
    const isPromotion = piece[1] === 'P' && 
      ((piece[0] === 'w' && targetSquare[1] === '8') ||
       (piece[0] === 'b' && targetSquare[1] === '1'));
    
    if (isPromotion) {
      return onMove({ ...move, promotion: 'q' });
    }
    
    return onMove(move);
  }

  return (
    <div className="board-container">
      <Chessboard
        position={position}
        boardOrientation={orientation}
        onSquareClick={onSquareClick}
        onPieceDrop={onPieceDrop}
        customSquareStyles={customSquareStyles}
        arePiecesDraggable={interactive}
        customBoardStyle={{
          borderRadius: '4px',
          boxShadow: '0 8px 32px rgba(0, 0, 0, 0.4)'
        }}
        customDarkSquareStyle={{ backgroundColor: '#7c6a5b' }}
        customLightSquareStyle={{ backgroundColor: '#d4c4b0' }}
      />
    </div>
  );
}

