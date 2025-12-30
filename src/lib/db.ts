import Dexie, { type EntityTable } from 'dexie';
import type { ReviewState, UserCard, Settings } from '../types';

// Database schema
const db = new Dexie('ChessOpeningsTrainer') as Dexie & {
  reviewStates: EntityTable<ReviewState, 'cardId'>;
  userCards: EntityTable<UserCard, 'cardId'>;
  settings: EntityTable<Settings & { id: number }, 'id'>;
};

db.version(1).stores({
  reviewStates: 'cardId, nextReview',
  userCards: 'cardId, addedAt, studyAs',
  settings: 'id'
});

export { db };

// Helper functions
export async function getReviewState(cardId: string): Promise<ReviewState | undefined> {
  return db.reviewStates.get(cardId);
}

export async function saveReviewState(state: ReviewState): Promise<void> {
  await db.reviewStates.put(state);
}

export async function getCardsForReview(limit: number = 20): Promise<ReviewState[]> {
  const now = new Date();
  return db.reviewStates
    .where('nextReview')
    .belowOrEqual(now)
    .limit(limit)
    .toArray();
}

export async function getUserCards(): Promise<UserCard[]> {
  return db.userCards.toArray();
}

export async function addUserCard(card: UserCard): Promise<void> {
  await db.userCards.put(card);
}

export async function removeUserCard(cardId: string): Promise<void> {
  await db.userCards.delete(cardId);
  await db.reviewStates.delete(cardId);
}

export async function getSettings(): Promise<Settings> {
  const stored = await db.settings.get(1);
  if (stored) {
    const { id: _, ...settings } = stored;
    return settings;
  }
  // Default settings
  return {
    boardOrientation: 'auto',
    newCardsPerDay: 10,
    showHints: true,
    soundEnabled: true
  };
}

export async function saveSettings(settings: Settings): Promise<void> {
  await db.settings.put({ ...settings, id: 1 });
}

// Get count of cards due for review
export async function getDueCount(): Promise<number> {
  const now = new Date();
  return db.reviewStates
    .where('nextReview')
    .belowOrEqual(now)
    .count();
}

// Get all review states for stats
export async function getAllReviewStates(): Promise<ReviewState[]> {
  return db.reviewStates.toArray();
}

// Initialize a new card with default review state
export function createInitialReviewState(cardId: string): ReviewState {
  return {
    cardId,
    easeFactor: 2.5,
    interval: 0,
    repetitions: 0,
    nextReview: new Date(),
    lastReview: null
  };
}

