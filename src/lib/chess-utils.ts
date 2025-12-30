import { Chess } from 'chess.js';
import type { Opening, Card } from '../types';

/**
 * Parse UCI move string into array of moves
 * e.g., "e2e4 c7c5 g1f3" -> ["e2e4", "c7c5", "g1f3"]
 */
export function parseUciMoves(uci: string): string[] {
  return uci.split(' ').filter(m => m.length > 0);
}

/**
 * Get the position before a specific move in the sequence
 * Returns FEN string
 */
export function getPositionBeforeMove(uciMoves: string[], moveIndex: number): string {
  const chess = new Chess();
  
  // Play all moves up to (but not including) the target move
  for (let i = 0; i < moveIndex; i++) {
    const move = uciMoves[i];
    const from = move.slice(0, 2);
    const to = move.slice(2, 4);
    const promotion = move.length > 4 ? move[4] : undefined;
    
    chess.move({ from, to, promotion });
  }
  
  return chess.fen();
}

/**
 * Get the expected move at a specific index
 */
export function getExpectedMove(uciMoves: string[], moveIndex: number): string {
  return uciMoves[moveIndex];
}

/**
 * Check if a user's move matches the expected move
 * User move comes from react-chessboard as { from, to, promotion? }
 */
export function checkMove(
  userMove: { from: string; to: string; promotion?: string },
  expectedUci: string
): boolean {
  const userUci = userMove.from + userMove.to + (userMove.promotion || '');
  return userUci === expectedUci;
}

/**
 * Convert UCI move to SAN (Standard Algebraic Notation) for display
 * e.g., "e2e4" -> "e4"
 */
export function uciToSan(fen: string, uci: string): string {
  const chess = new Chess(fen);
  const from = uci.slice(0, 2);
  const to = uci.slice(2, 4);
  const promotion = uci.length > 4 ? uci[4] : undefined;
  
  try {
    const move = chess.move({ from, to, promotion });
    return move.san;
  } catch {
    return uci; // Fallback to UCI if conversion fails
  }
}

/**
 * Create trainable cards from an opening
 * 
 * For an opening with moves: 1. e4 c5 2. Nf3 e6
 * If studying as White, we create cards to test: e4, Nf3
 * If studying as Black, we create cards to test: c5, e6
 */
export function createCardsFromOpening(
  opening: Opening,
  studyAs: 'white' | 'black'
): Card[] {
  const moves = parseUciMoves(opening.uci);
  const cards: Card[] = [];
  
  // White moves are at even indices (0, 2, 4...)
  // Black moves are at odd indices (1, 3, 5...)
  const startIndex = studyAs === 'white' ? 0 : 1;
  
  for (let i = startIndex; i < moves.length; i += 2) {
    cards.push({
      id: `${opening.epdhash}-${i}`,
      eco: opening.eco,
      name: opening.name,
      pgn: opening.pgn,
      uci: opening.uci,
      epd: opening.epd,
      moveIndex: i,
      studyAs
    });
  }
  
  return cards;
}

/**
 * Get move number and color from move index
 * e.g., index 0 -> "1." (White's first move)
 *       index 1 -> "1..." (Black's first move)
 *       index 2 -> "2." (White's second move)
 */
export function getMoveLabel(moveIndex: number): string {
  const moveNumber = Math.floor(moveIndex / 2) + 1;
  const isWhite = moveIndex % 2 === 0;
  return isWhite ? `${moveNumber}.` : `${moveNumber}...`;
}

/**
 * Format PGN up to a certain move for display
 * Highlights what comes before the move being tested
 */
export function formatPgnUpToMove(pgn: string, uci: string, moveIndex: number): string {
  const moves = parseUciMoves(uci);
  const chess = new Chess();
  const sanMoves: string[] = [];
  
  for (let i = 0; i < moveIndex; i++) {
    const move = moves[i];
    const from = move.slice(0, 2);
    const to = move.slice(2, 4);
    const promotion = move.length > 4 ? move[4] : undefined;
    
    try {
      const result = chess.move({ from, to, promotion });
      sanMoves.push(result.san);
    } catch {
      break;
    }
  }
  
  // Format with move numbers
  let formatted = '';
  for (let i = 0; i < sanMoves.length; i++) {
    if (i % 2 === 0) {
      formatted += `${Math.floor(i / 2) + 1}. `;
    }
    formatted += sanMoves[i] + ' ';
  }
  
  return formatted.trim();
}

/**
 * Get legal moves for the current position
 */
export function getLegalMoves(fen: string): string[] {
  const chess = new Chess(fen);
  return chess.moves({ verbose: true }).map(m => m.from + m.to + (m.promotion || ''));
}

/**
 * Validate that a FEN position is valid
 */
export function isValidFen(fen: string): boolean {
  try {
    new Chess(fen);
    return true;
  } catch {
    return false;
  }
}

