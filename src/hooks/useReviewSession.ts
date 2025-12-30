import { useState, useCallback, useEffect } from 'react';
import type { Card, ReviewState, SimpleReviewResult, Opening } from '../types';
import { 
  db, 
  getCardsForReview, 
  saveReviewState, 
  createInitialReviewState,
  getDueCount 
} from '../lib/db';
import { calculateNextReview, getIntervalPreview } from '../lib/spaced-repetition';
import { createCardsFromOpening, parseUciMoves, getPositionBeforeMove, getExpectedMove } from '../lib/chess-utils';

interface ReviewSessionState {
  cards: Card[];
  currentIndex: number;
  showingAnswer: boolean;
  sessionComplete: boolean;
  currentPosition: string; // FEN
  expectedMove: string;    // UCI
  stats: {
    reviewed: number;
    correct: number;
    incorrect: number;
  };
}

interface UseReviewSessionResult {
  state: ReviewSessionState;
  dueCount: number;
  loading: boolean;
  
  // Actions
  startSession: (cards: Card[]) => void;
  checkMove: (move: { from: string; to: string; promotion?: string }) => boolean;
  showAnswer: () => void;
  submitReview: (result: SimpleReviewResult) => Promise<void>;
  skipCard: () => void;
  resetSession: () => void;
  
  // For displaying intervals
  getIntervals: () => { again: string; hard: string; good: string; easy: string } | null;
  
  // Current card helpers
  currentCard: Card | null;
  currentReviewState: ReviewState | null;
}

const initialState: ReviewSessionState = {
  cards: [],
  currentIndex: 0,
  showingAnswer: false,
  sessionComplete: false,
  currentPosition: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
  expectedMove: '',
  stats: { reviewed: 0, correct: 0, incorrect: 0 }
};

export function useReviewSession(): UseReviewSessionResult {
  const [state, setState] = useState<ReviewSessionState>(initialState);
  const [currentReviewState, setCurrentReviewState] = useState<ReviewState | null>(null);
  const [dueCount, setDueCount] = useState(0);
  const [loading, setLoading] = useState(true);

  // Load due count on mount
  useEffect(() => {
    getDueCount().then(count => {
      setDueCount(count);
      setLoading(false);
    });
  }, []);

  const currentCard = state.cards[state.currentIndex] || null;

  // Load review state when card changes
  useEffect(() => {
    if (!currentCard) {
      setCurrentReviewState(null);
      return;
    }

    db.reviewStates.get(currentCard.id).then(reviewState => {
      setCurrentReviewState(reviewState || createInitialReviewState(currentCard.id));
    });
  }, [currentCard]);

  const setupCurrentCard = useCallback((cards: Card[], index: number) => {
    if (index >= cards.length) {
      setState(prev => ({ ...prev, sessionComplete: true }));
      return;
    }

    const card = cards[index];
    const moves = parseUciMoves(card.uci);
    const position = getPositionBeforeMove(moves, card.moveIndex);
    const expected = getExpectedMove(moves, card.moveIndex);

    setState(prev => ({
      ...prev,
      cards,
      currentIndex: index,
      currentPosition: position,
      expectedMove: expected,
      showingAnswer: false,
      sessionComplete: false
    }));
  }, []);

  const startSession = useCallback((cards: Card[]) => {
    setState({ ...initialState, cards });
    setupCurrentCard(cards, 0);
  }, [setupCurrentCard]);

  const checkMove = useCallback((move: { from: string; to: string; promotion?: string }): boolean => {
    const userUci = move.from + move.to + (move.promotion || '');
    const isCorrect = userUci === state.expectedMove;
    
    setState(prev => ({
      ...prev,
      showingAnswer: true,
      stats: {
        ...prev.stats,
        correct: isCorrect ? prev.stats.correct + 1 : prev.stats.correct,
        incorrect: isCorrect ? prev.stats.incorrect : prev.stats.incorrect + 1
      }
    }));
    
    return isCorrect;
  }, [state.expectedMove]);

  const showAnswer = useCallback(() => {
    setState(prev => ({ ...prev, showingAnswer: true }));
  }, []);

  const submitReview = useCallback(async (result: SimpleReviewResult) => {
    if (!currentCard || !currentReviewState) return;

    const newState = calculateNextReview(currentReviewState, result);
    await saveReviewState(newState);
    
    // Update stats
    setState(prev => ({
      ...prev,
      stats: { ...prev.stats, reviewed: prev.stats.reviewed + 1 }
    }));

    // Move to next card
    const nextIndex = state.currentIndex + 1;
    if (nextIndex >= state.cards.length) {
      setState(prev => ({ ...prev, sessionComplete: true }));
    } else {
      setupCurrentCard(state.cards, nextIndex);
    }

    // Update due count
    const count = await getDueCount();
    setDueCount(count);
  }, [currentCard, currentReviewState, state.currentIndex, state.cards, setupCurrentCard]);

  const skipCard = useCallback(() => {
    const nextIndex = state.currentIndex + 1;
    if (nextIndex >= state.cards.length) {
      setState(prev => ({ ...prev, sessionComplete: true }));
    } else {
      setupCurrentCard(state.cards, nextIndex);
    }
  }, [state.currentIndex, state.cards, setupCurrentCard]);

  const resetSession = useCallback(() => {
    setState(initialState);
    setCurrentReviewState(null);
  }, []);

  const getIntervals = useCallback(() => {
    if (!currentReviewState) return null;
    return getIntervalPreview(currentReviewState);
  }, [currentReviewState]);

  return {
    state,
    dueCount,
    loading,
    startSession,
    checkMove,
    showAnswer,
    submitReview,
    skipCard,
    resetSession,
    getIntervals,
    currentCard,
    currentReviewState
  };
}

// Helper to create a study session from selected openings
export function createStudySession(
  openings: Opening[],
  studyAs: 'white' | 'black',
  limit: number = 20
): Card[] {
  const allCards: Card[] = [];
  
  for (const opening of openings) {
    const cards = createCardsFromOpening(opening, studyAs);
    allCards.push(...cards);
  }
  
  // Shuffle and limit
  const shuffled = allCards.sort(() => Math.random() - 0.5);
  return shuffled.slice(0, limit);
}

