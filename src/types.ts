// Opening data from openings.json
export interface Opening {
  'evo-volume': string | null;
  eco: string;
  name: string;
  pgn: string;
  uci: string;
  epd: string;
  epdhash: string;
}

// A trainable card - represents a specific position to learn
export interface Card {
  id: string;              // epdhash
  eco: string;
  name: string;
  pgn: string;
  uci: string;             // Full move sequence in UCI
  epd: string;             // Final position EPD
  
  // For training: which move(s) to test
  // e.g., for "1. e4 c5 2. Nf3", we might test the user on "Nf3"
  moveIndex: number;       // Which move in the sequence to test (0-indexed)
  studyAs: 'white' | 'black';
}

// Review state for a card (SM-2 algorithm)
export interface ReviewState {
  cardId: string;
  easeFactor: number;      // Default 2.5, minimum 1.3
  interval: number;        // Days until next review
  repetitions: number;     // Number of consecutive correct reviews
  nextReview: Date;
  lastReview: Date | null;
}

// User's card collection
export interface UserCard {
  cardId: string;
  addedAt: Date;
  studyAs: 'white' | 'black';
}

// Review quality for SM-2
export type ReviewQuality = 0 | 1 | 2 | 3 | 4 | 5;
// 0 - Complete blackout, no recall
// 1 - Incorrect, but recognized the answer
// 2 - Incorrect, but answer was easy to recall once shown
// 3 - Correct with serious difficulty
// 4 - Correct with some hesitation
// 5 - Perfect response

// Simplified for chess (binary correct/incorrect with confidence)
export type SimpleReviewResult = 'again' | 'hard' | 'good' | 'easy';

// Study session state
export interface StudySession {
  cardsToReview: Card[];
  currentIndex: number;
  results: Array<{
    cardId: string;
    result: SimpleReviewResult;
    timestamp: Date;
  }>;
}

// App settings
export interface Settings {
  boardOrientation: 'white' | 'black' | 'auto';
  newCardsPerDay: number;
  showHints: boolean;
  soundEnabled: boolean;
}

// Position Tree types (for OpenTrainer mode)
export interface Continuation {
  uci: string;      // e.g., "e2e4"
  san: string;      // e.g., "e4"
  nextEpd: string;  // Position after this move
  openings: string[]; // Which openings use this move
}

export type PositionTree = Record<string, Continuation[]>;

export interface OpeningInfo {
  epd: string;          // Target position for this opening
  pgn: string;          // Moves to reach this position
  variations: string[]; // Known sub-variations
}

export type OpeningIndex = Record<string, OpeningInfo>;

