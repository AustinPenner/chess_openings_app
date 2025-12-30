import { useState, useMemo } from 'react';
import { Board } from './Board';
import { useOpenTrainer } from '../hooks/useOpenTrainer';
import { searchOpenings, getOpeningNames } from '../lib/position-tree';

export function OpenTrainer() {
  const {
    state,
    index,
    loading,
    error,
    selectOpening,
    makeMove,
    reset,
    tryAgain
  } = useOpenTrainer();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStudyAs, setSelectedStudyAs] = useState<'white' | 'black'>('white');

  // Filter openings based on search
  const filteredOpenings = useMemo(() => {
    if (!index) return [];
    if (!searchQuery) return getOpeningNames(index).slice(0, 50);
    return searchOpenings(index, searchQuery);
  }, [index, searchQuery]);

  const handleMove = (move: { from: string; to: string; promotion?: string }): boolean => {
    return makeMove(move);
  };

  const handleSelectOpening = (name: string) => {
    selectOpening(name, selectedStudyAs);
  };

  if (loading) {
    return (
      <div className="open-trainer loading">
        <div className="loading-spinner"></div>
        <p>Loading opening database...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="open-trainer error">
        <h2>Error loading data</h2>
        <p>{error}</p>
        <button onClick={() => window.location.reload()} className="btn btn-primary">
          Retry
        </button>
      </div>
    );
  }

  // Opening selection screen
  if (state.phase === 'select-opening') {
    return (
      <div className="open-trainer select-phase">
        <div className="trainer-header">
          <h1>OpenTrainer</h1>
          <p className="subtitle">Play through complete opening lines</p>
        </div>

        <div className="trainer-controls">
          <div className="search-section">
            <input
              type="text"
              placeholder="Search openings... (e.g., Ruy Lopez, Sicilian)"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="search-input"
              autoFocus
            />
          </div>

          <div className="study-as-selector">
            <label>Study as:</label>
            <div className="toggle-buttons">
              <button
                className={`toggle-btn ${selectedStudyAs === 'white' ? 'active' : ''}`}
                onClick={() => setSelectedStudyAs('white')}
              >
                ♔ White
              </button>
              <button
                className={`toggle-btn ${selectedStudyAs === 'black' ? 'active' : ''}`}
                onClick={() => setSelectedStudyAs('black')}
              >
                ♚ Black
              </button>
            </div>
          </div>
        </div>

        <div className="openings-list compact">
          {filteredOpenings.map(name => (
            <button
              key={name}
              className="opening-select-btn"
              onClick={() => handleSelectOpening(name)}
            >
              <span className="opening-name">{name}</span>
              {index && index[name] && (
                <span className="variation-count">
                  {index[name].variations.length} variations
                </span>
              )}
            </button>
          ))}
          {filteredOpenings.length === 0 && (
            <p className="no-results">No openings found</p>
          )}
        </div>
      </div>
    );
  }

  // Playing screen
  const { chess, studyAs, selectedOpening, phase, lastMove, wrongMove, expectedMove, moveHistory, currentVariation } = state;
  const isUserTurn = (chess.turn() === 'w') === (studyAs === 'white');

  return (
    <div className="open-trainer playing-phase">
      <div className="trainer-info">
        <div className="opening-badge">
          <span className="opening-name">{selectedOpening}</span>
          {currentVariation !== selectedOpening && (
            <span className="variation-name">→ {currentVariation}</span>
          )}
        </div>
        
        <div className="phase-indicator">
          {phase === 'playing-to-target' && (
            <span className="phase-tag reaching">Reaching position...</span>
          )}
          {phase === 'exploring' && (
            <span className="phase-tag exploring">Exploring variations</span>
          )}
          {phase === 'wrong-move' && (
            <span className="phase-tag wrong">Not a book move!</span>
          )}
          {phase === 'book-exhausted' && (
            <span className="phase-tag complete">End of book</span>
          )}
        </div>
      </div>

      <div className="move-history">
        {moveHistory.map((m, i) => (
          <span key={i} className={`move ${m.byUser ? 'user' : 'opponent'}`}>
            {i % 2 === 0 && <span className="move-number">{Math.floor(i / 2) + 1}.</span>}
            {m.san}
          </span>
        ))}
        {isUserTurn && phase === 'exploring' && (
          <span className="move your-turn">?</span>
        )}
      </div>

      <div className="board-section">
        <Board
          position={chess.fen()}
          orientation={studyAs}
          onMove={phase === 'wrong-move' || phase === 'book-exhausted' ? undefined : handleMove}
          interactive={phase !== 'wrong-move' && phase !== 'book-exhausted'}
          lastMove={lastMove || undefined}
        />
      </div>

      {/* Wrong move feedback */}
      {phase === 'wrong-move' && (
        <div className="feedback wrong-feedback">
          <div className="feedback-content">
            <p className="wrong-move-text">
              <strong>{wrongMove?.san}</strong> is not a book move
            </p>
            {expectedMove && (
              <p className="expected-move-text">
                Try: <strong>{expectedMove.san}</strong>
                <span className="leads-to">
                  ({expectedMove.openings[0]})
                </span>
              </p>
            )}
          </div>
          <div className="feedback-actions">
            <button onClick={tryAgain} className="btn btn-primary">
              Try Again
            </button>
            <button onClick={reset} className="btn btn-secondary">
              New Opening
            </button>
          </div>
        </div>
      )}

      {/* Book exhausted */}
      {phase === 'book-exhausted' && (
        <div className="feedback complete-feedback">
          <div className="feedback-content">
            <p className="complete-text">
              🎉 You've reached the end of the book for this line!
            </p>
            <p className="final-variation">
              Final position: <strong>{currentVariation}</strong>
            </p>
          </div>
          <div className="feedback-actions">
            <button onClick={tryAgain} className="btn btn-primary">
              Play Again
            </button>
            <button onClick={reset} className="btn btn-secondary">
              New Opening
            </button>
          </div>
        </div>
      )}

      {/* Normal playing state - show hint about whose turn */}
      {(phase === 'playing-to-target' || phase === 'exploring') && (
        <div className="turn-indicator">
          {isUserTurn ? (
            <span className="your-turn-text">Your move</span>
          ) : (
            <span className="waiting-text">Opponent thinking...</span>
          )}
        </div>
      )}
    </div>
  );
}

