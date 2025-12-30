import type { PositionTree, OpeningIndex, Continuation } from '../types';
import { Chess } from 'chess.js';

let positionTree: PositionTree | null = null;
let openingIndex: OpeningIndex | null = null;

export async function loadPositionTree(): Promise<PositionTree> {
  if (positionTree) return positionTree;
  
  const response = await fetch('/data/position_tree.json');
  if (!response.ok) {
    throw new Error('Failed to load position tree');
  }
  positionTree = await response.json();
  return positionTree!;
}

export async function loadOpeningIndex(): Promise<OpeningIndex> {
  if (openingIndex) return openingIndex;
  
  const response = await fetch('/data/opening_index.json');
  if (!response.ok) {
    throw new Error('Failed to load opening index');
  }
  openingIndex = await response.json();
  return openingIndex!;
}

/**
 * Get all book moves from a given position
 */
export function getContinuations(tree: PositionTree, epd: string): Continuation[] {
  return tree[epd] || [];
}

/**
 * Check if a move is a book move and return the continuation info
 */
export function findContinuation(
  tree: PositionTree, 
  epd: string, 
  uci: string
): Continuation | null {
  const continuations = tree[epd] || [];
  return continuations.find(c => c.uci === uci) || null;
}

/**
 * Get a random book move for the opponent
 * Optionally filter to moves that lead toward a specific opening
 */
export function getRandomContinuation(
  tree: PositionTree,
  epd: string,
  preferOpening?: string
): Continuation | null {
  const continuations = tree[epd] || [];
  if (continuations.length === 0) return null;
  
  // If we have a preferred opening, try to find moves that lead to it
  if (preferOpening) {
    const matchingContinuations = continuations.filter(c => 
      c.openings.some(o => o === preferOpening || o.startsWith(preferOpening))
    );
    if (matchingContinuations.length > 0) {
      return matchingContinuations[Math.floor(Math.random() * matchingContinuations.length)];
    }
  }
  
  // Otherwise pick any random continuation
  return continuations[Math.floor(Math.random() * continuations.length)];
}

/**
 * Convert FEN to EPD (first 4 fields only)
 */
export function fenToEpd(fen: string): string {
  return fen.split(' ').slice(0, 4).join(' ');
}

/**
 * Get the current EPD from a chess.js instance
 */
export function getEpd(chess: Chess): string {
  return fenToEpd(chess.fen());
}

/**
 * Parse the PGN from opening index to get the move sequence as UCI
 */
export function pgnToUciMoves(pgn: string): string[] {
  const chess = new Chess();
  const moves: string[] = [];
  
  // Parse PGN - remove move numbers and split
  const moveTokens = pgn
    .replace(/\d+\./g, '')  // Remove move numbers
    .trim()
    .split(/\s+/)
    .filter(t => t.length > 0);
  
  for (const san of moveTokens) {
    try {
      const move = chess.move(san);
      if (move) {
        moves.push(move.from + move.to + (move.promotion || ''));
      }
    } catch {
      break;
    }
  }
  
  return moves;
}

/**
 * Search openings by name
 */
export function searchOpenings(index: OpeningIndex, query: string): string[] {
  const lowerQuery = query.toLowerCase();
  return Object.keys(index)
    .filter(name => name.toLowerCase().includes(lowerQuery))
    .sort((a, b) => {
      // Prefer exact matches and shorter names
      const aExact = a.toLowerCase() === lowerQuery;
      const bExact = b.toLowerCase() === lowerQuery;
      if (aExact && !bExact) return -1;
      if (bExact && !aExact) return 1;
      return a.length - b.length;
    })
    .slice(0, 50);
}

/**
 * Get all base opening names (sorted)
 */
export function getOpeningNames(index: OpeningIndex): string[] {
  return Object.keys(index).sort();
}

