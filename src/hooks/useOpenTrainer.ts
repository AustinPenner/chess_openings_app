import { useState, useCallback, useEffect } from 'react';
import { Chess } from 'chess.js';
import type { PositionTree, OpeningIndex, Continuation } from '../types';
import { 
  loadPositionTree, 
  loadOpeningIndex, 
  getContinuations,
  findContinuation,
  getRandomContinuation,
  getEpd,
  pgnToUciMoves
} from '../lib/position-tree';

export type TrainerPhase = 
  | 'loading'
  | 'select-opening'
  | 'playing-to-target'  // Playing the main line to reach the opening
  | 'exploring'          // Past the target, exploring variations
  | 'wrong-move'         // User played a non-book move
  | 'book-exhausted';    // No more book moves available

export interface OpenTrainerState {
  phase: TrainerPhase;
  selectedOpening: string | null;
  studyAs: 'white' | 'black';
  chess: Chess;
  currentEpd: string;
  targetEpd: string | null;
  targetMoves: string[];     // UCI moves to reach target
  targetMoveIndex: number;   // How far through the target line
  lastMove: { from: string; to: string } | null;
  wrongMove: { from: string; to: string; san: string } | null;
  expectedMove: Continuation | null;
  moveHistory: Array<{ san: string; byUser: boolean }>;
  currentVariation: string;  // Which variation we're in
}

interface UseOpenTrainerResult {
  state: OpenTrainerState;
  tree: PositionTree | null;
  index: OpeningIndex | null;
  loading: boolean;
  error: string | null;
  
  // Actions
  selectOpening: (name: string, studyAs: 'white' | 'black') => void;
  makeMove: (move: { from: string; to: string; promotion?: string }) => boolean;
  reset: () => void;
  tryAgain: () => void;  // Restart current opening
}

const STARTING_EPD = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -';

function createInitialState(): OpenTrainerState {
  return {
    phase: 'loading',
    selectedOpening: null,
    studyAs: 'white',
    chess: new Chess(),
    currentEpd: STARTING_EPD,
    targetEpd: null,
    targetMoves: [],
    targetMoveIndex: 0,
    lastMove: null,
    wrongMove: null,
    expectedMove: null,
    moveHistory: [],
    currentVariation: ''
  };
}

export function useOpenTrainer(): UseOpenTrainerResult {
  const [state, setState] = useState<OpenTrainerState>(createInitialState);
  const [tree, setTree] = useState<PositionTree | null>(null);
  const [index, setIndex] = useState<OpeningIndex | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Load data on mount
  useEffect(() => {
    Promise.all([loadPositionTree(), loadOpeningIndex()])
      .then(([treeData, indexData]) => {
        setTree(treeData);
        setIndex(indexData);
        setState(prev => ({ ...prev, phase: 'select-opening' }));
      })
      .catch(err => {
        setError(err instanceof Error ? err.message : 'Failed to load data');
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  const selectOpening = useCallback((name: string, studyAs: 'white' | 'black') => {
    if (!index || !tree) return;
    
    const openingInfo = index[name];
    if (!openingInfo) return;
    
    const chess = new Chess();
    const targetMoves = pgnToUciMoves(openingInfo.pgn);
    
    setState({
      phase: 'playing-to-target',
      selectedOpening: name,
      studyAs,
      chess,
      currentEpd: getEpd(chess),
      targetEpd: openingInfo.epd,
      targetMoves,
      targetMoveIndex: 0,
      lastMove: null,
      wrongMove: null,
      expectedMove: null,
      moveHistory: [],
      currentVariation: name
    });
    
    // If it's opponent's turn first, make the opening move
    const isUserTurn = (chess.turn() === 'w') === (studyAs === 'white');
    if (!isUserTurn && targetMoves.length > 0) {
      // Make the first move for the opponent
      const firstMove = targetMoves[0];
      const from = firstMove.slice(0, 2);
      const to = firstMove.slice(2, 4);
      const promotion = firstMove.length > 4 ? firstMove[4] : undefined;
      
      const move = chess.move({ from, to, promotion });
      if (move) {
        setState(prev => ({
          ...prev,
          chess,
          currentEpd: getEpd(chess),
          targetMoveIndex: 1,
          lastMove: { from, to },
          moveHistory: [{ san: move.san, byUser: false }]
        }));
      }
    }
  }, [index, tree]);

  const makeMove = useCallback((move: { from: string; to: string; promotion?: string }): boolean => {
    if (!tree) return false;
    
    const { chess, phase, studyAs, targetMoves, targetMoveIndex, selectedOpening } = state;
    const userUci = move.from + move.to + (move.promotion || '');
    const currentEpd = getEpd(chess);
    
    // Try to make the move
    let result;
    try {
      result = chess.move(move);
      if (!result) return false;
    } catch {
      return false;
    }
    
    const newEpd = getEpd(chess);
    
    if (phase === 'playing-to-target') {
      // Check if this is the expected move in the main line
      const expectedUci = targetMoves[targetMoveIndex];
      
      if (userUci === expectedUci) {
        // Correct! Check if we've reached the target
        const newTargetIndex = targetMoveIndex + 1;
        const reachedTarget = newTargetIndex >= targetMoves.length;
        
        // Make opponent's response if not at target yet and it's their turn
        let opponentMove: { from: string; to: string } | null = null;
        let opponentSan = '';
        
        if (!reachedTarget) {
          const nextMove = targetMoves[newTargetIndex];
          if (nextMove) {
            const from = nextMove.slice(0, 2);
            const to = nextMove.slice(2, 4);
            const promotion = nextMove.length > 4 ? nextMove[4] : undefined;
            
            const oppResult = chess.move({ from, to, promotion });
            if (oppResult) {
              opponentMove = { from, to };
              opponentSan = oppResult.san;
            }
          }
        }
        
        const finalReachedTarget = (newTargetIndex + (opponentMove ? 1 : 0)) >= targetMoves.length;
        
        setState(prev => ({
          ...prev,
          chess,
          currentEpd: getEpd(chess),
          targetMoveIndex: newTargetIndex + (opponentMove ? 1 : 0),
          lastMove: opponentMove || { from: move.from, to: move.to },
          phase: finalReachedTarget ? 'exploring' : 'playing-to-target',
          moveHistory: [
            ...prev.moveHistory,
            { san: result.san, byUser: true },
            ...(opponentSan ? [{ san: opponentSan, byUser: false }] : [])
          ]
        }));
        
        // If we just reached exploring phase, opponent might need to move
        if (finalReachedTarget) {
          const exploringEpd = getEpd(chess);
          const isUserTurn = (chess.turn() === 'w') === (studyAs === 'white');
          
          if (!isUserTurn) {
            // Opponent's turn - pick a random book move
            const continuation = getRandomContinuation(tree, exploringEpd, selectedOpening || undefined);
            
            if (continuation) {
              const from = continuation.uci.slice(0, 2);
              const to = continuation.uci.slice(2, 4);
              const promotion = continuation.uci.length > 4 ? continuation.uci[4] : undefined;
              
              const oppResult = chess.move({ from, to, promotion });
              if (oppResult) {
                setState(prev => ({
                  ...prev,
                  chess,
                  currentEpd: getEpd(chess),
                  lastMove: { from, to },
                  moveHistory: [...prev.moveHistory, { san: oppResult.san, byUser: false }],
                  currentVariation: continuation.openings[0] || prev.currentVariation
                }));
              }
            }
          }
        }
        
        return true;
      } else {
        // Wrong move - undo and show error
        chess.undo();
        
        // Find what the expected move was
        const continuation = findContinuation(tree, currentEpd, expectedUci);
        
        setState(prev => ({
          ...prev,
          phase: 'wrong-move',
          wrongMove: { from: move.from, to: move.to, san: result.san },
          expectedMove: continuation
        }));
        
        return false;
      }
    } else if (phase === 'exploring') {
      // Check if this is a book move
      const continuation = findContinuation(tree, currentEpd, userUci);
      
      if (continuation) {
        // Good book move! Now opponent responds
        const isUserTurn = (chess.turn() === 'w') === (studyAs === 'white');
        
        let opponentMove: { from: string; to: string } | null = null;
        let opponentSan = '';
        let newVariation = continuation.openings[0] || state.currentVariation;
        
        if (!isUserTurn) {
          // It's now opponent's turn - pick a random book move
          const newEpdAfterUser = getEpd(chess);
          const oppContinuation = getRandomContinuation(tree, newEpdAfterUser, selectedOpening || undefined);
          
          if (oppContinuation) {
            const from = oppContinuation.uci.slice(0, 2);
            const to = oppContinuation.uci.slice(2, 4);
            const promotion = oppContinuation.uci.length > 4 ? oppContinuation.uci[4] : undefined;
            
            const oppResult = chess.move({ from, to, promotion });
            if (oppResult) {
              opponentMove = { from, to };
              opponentSan = oppResult.san;
              newVariation = oppContinuation.openings[0] || newVariation;
            }
          } else {
            // No book moves for opponent - book exhausted
            setState(prev => ({
              ...prev,
              chess,
              currentEpd: getEpd(chess),
              lastMove: { from: move.from, to: move.to },
              phase: 'book-exhausted',
              moveHistory: [...prev.moveHistory, { san: result.san, byUser: true }],
              currentVariation: newVariation
            }));
            return true;
          }
        }
        
        // Check if there are any book moves left for the user
        const finalEpd = getEpd(chess);
        const userContinuations = getContinuations(tree, finalEpd);
        const hasBookMoves = userContinuations.length > 0;
        
        setState(prev => ({
          ...prev,
          chess,
          currentEpd: finalEpd,
          lastMove: opponentMove || { from: move.from, to: move.to },
          phase: hasBookMoves ? 'exploring' : 'book-exhausted',
          moveHistory: [
            ...prev.moveHistory,
            { san: result.san, byUser: true },
            ...(opponentSan ? [{ san: opponentSan, byUser: false }] : [])
          ],
          currentVariation: newVariation
        }));
        
        return true;
      } else {
        // Not a book move
        chess.undo();
        
        // Find any book moves to suggest
        const bookMoves = getContinuations(tree, currentEpd);
        
        setState(prev => ({
          ...prev,
          phase: 'wrong-move',
          wrongMove: { from: move.from, to: move.to, san: result.san },
          expectedMove: bookMoves.length > 0 ? bookMoves[0] : null
        }));
        
        return false;
      }
    }
    
    return false;
  }, [state, tree]);

  const reset = useCallback(() => {
    setState({
      ...createInitialState(),
      phase: 'select-opening'
    });
  }, []);

  const tryAgain = useCallback(() => {
    if (!state.selectedOpening) {
      reset();
      return;
    }
    selectOpening(state.selectedOpening, state.studyAs);
  }, [state.selectedOpening, state.studyAs, selectOpening, reset]);

  return {
    state,
    tree,
    index,
    loading,
    error,
    selectOpening,
    makeMove,
    reset,
    tryAgain
  };
}

