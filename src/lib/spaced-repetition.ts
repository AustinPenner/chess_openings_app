import type { ReviewState, SimpleReviewResult, ReviewQuality } from '../types';

/**
 * SM-2 Spaced Repetition Algorithm
 * 
 * Maps simple review results to SM-2 quality scores:
 * - again (0): Complete failure, reset
 * - hard (3): Correct but difficult
 * - good (4): Correct with some hesitation  
 * - easy (5): Perfect recall
 */

function mapResultToQuality(result: SimpleReviewResult): ReviewQuality {
  switch (result) {
    case 'again': return 0;
    case 'hard': return 3;
    case 'good': return 4;
    case 'easy': return 5;
  }
}

/**
 * Calculate the next review state based on the user's response
 */
export function calculateNextReview(
  currentState: ReviewState,
  result: SimpleReviewResult
): ReviewState {
  const quality = mapResultToQuality(result);
  
  let { easeFactor, interval, repetitions } = currentState;
  
  if (quality < 3) {
    // Failed review - reset repetitions, short interval
    repetitions = 0;
    interval = 1; // Review again in 1 day (or could be minutes for learning phase)
  } else {
    // Successful review
    if (repetitions === 0) {
      interval = 1;
    } else if (repetitions === 1) {
      interval = 6;
    } else {
      interval = Math.round(interval * easeFactor);
    }
    repetitions += 1;
    
    // Update ease factor
    easeFactor = easeFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02));
    
    // Minimum ease factor is 1.3
    if (easeFactor < 1.3) {
      easeFactor = 1.3;
    }
  }
  
  // Adjust interval based on result
  if (result === 'hard' && interval > 1) {
    interval = Math.max(1, Math.round(interval * 0.8));
  } else if (result === 'easy') {
    interval = Math.round(interval * 1.3);
  }
  
  // Calculate next review date
  const nextReview = new Date();
  nextReview.setDate(nextReview.getDate() + interval);
  
  return {
    ...currentState,
    easeFactor,
    interval,
    repetitions,
    nextReview,
    lastReview: new Date()
  };
}

/**
 * Get intervals for preview (what user will see before choosing)
 */
export function getIntervalPreview(state: ReviewState): {
  again: string;
  hard: string;
  good: string;
  easy: string;
} {
  const formatInterval = (days: number): string => {
    if (days < 1) return '<1d';
    if (days === 1) return '1d';
    if (days < 30) return `${days}d`;
    if (days < 365) return `${Math.round(days / 30)}mo`;
    return `${(days / 365).toFixed(1)}y`;
  };
  
  const againState = calculateNextReview(state, 'again');
  const hardState = calculateNextReview(state, 'hard');
  const goodState = calculateNextReview(state, 'good');
  const easyState = calculateNextReview(state, 'easy');
  
  return {
    again: formatInterval(againState.interval),
    hard: formatInterval(hardState.interval),
    good: formatInterval(goodState.interval),
    easy: formatInterval(easyState.interval)
  };
}

/**
 * Check if a card is due for review
 */
export function isDue(state: ReviewState): boolean {
  return new Date() >= new Date(state.nextReview);
}

/**
 * Sort cards by priority (most overdue first)
 */
export function sortByPriority(states: ReviewState[]): ReviewState[] {
  const now = new Date().getTime();
  return [...states].sort((a, b) => {
    const aOverdue = now - new Date(a.nextReview).getTime();
    const bOverdue = now - new Date(b.nextReview).getTime();
    return bOverdue - aOverdue; // Most overdue first
  });
}

