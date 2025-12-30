import { useState, useCallback } from 'react';
import { OpeningPicker } from './components/OpeningPicker';
import { CardReview } from './components/CardReview';
import { SessionComplete } from './components/SessionComplete';
import { OpenTrainer } from './components/OpenTrainer';
import { useOpenings } from './hooks/useOpenings';
import { useReviewSession, createStudySession } from './hooks/useReviewSession';
import type { Opening } from './types';
import './index.css';

type AppMode = 'select' | 'cards' | 'opentrainer';
type CardView = 'picker' | 'study' | 'complete';

function App() {
  const [mode, setMode] = useState<AppMode>('select');
  const [cardView, setCardView] = useState<CardView>('picker');
  
  const { openings, loading: openingsLoading, error } = useOpenings();
  const {
    state,
    startSession,
    submitReview,
    resetSession,
    getIntervals,
    currentCard
  } = useReviewSession();

  const handleStartStudy = useCallback((selected: Opening[], studyAs: 'white' | 'black') => {
    const cards = createStudySession(selected, studyAs, 20);
    if (cards.length > 0) {
      startSession(cards);
      setCardView('study');
    }
  }, [startSession]);

  const handleReview = useCallback(async (result: Parameters<typeof submitReview>[0]) => {
    await submitReview(result);
    
    if (state.currentIndex >= state.cards.length - 1) {
      setCardView('complete');
    }
  }, [submitReview, state.currentIndex, state.cards.length]);

  const handleBackToModeSelect = useCallback(() => {
    resetSession();
    setCardView('picker');
    setMode('select');
  }, [resetSession]);

  const handleBackToCardPicker = useCallback(() => {
    resetSession();
    setCardView('picker');
  }, [resetSession]);

  if (error) {
    return (
      <div className="app error-state">
        <div className="error-message">
          <h2>Failed to load openings</h2>
          <p>{error}</p>
          <button onClick={() => window.location.reload()} className="btn btn-primary">
            Retry
          </button>
        </div>
      </div>
    );
  }

  // Mode selection screen
  if (mode === 'select') {
    return (
      <div className="app">
        <main className="app-main">
          <div className="mode-select">
            <h1 className="app-title">Chess Openings Trainer</h1>
            <p className="app-subtitle">Choose your training mode</p>
            
            <div className="mode-cards">
              <button 
                className="mode-card"
                onClick={() => setMode('cards')}
              >
                <div className="mode-icon">🃏</div>
                <h2>Card Review</h2>
                <p>Anki-style flashcards with spaced repetition. See a position, play the correct move, rate your recall.</p>
                <span className="mode-tag">Best for memorization</span>
              </button>
              
              <button 
                className="mode-card"
                onClick={() => setMode('opentrainer')}
              >
                <div className="mode-icon">♟️</div>
                <h2>OpenTrainer</h2>
                <p>Play through complete opening lines. Choose an opening and play all the moves until the book runs out.</p>
                <span className="mode-tag">Best for understanding</span>
              </button>
            </div>
          </div>
        </main>
        
        <footer className="app-footer">
          <p>Chess Openings Trainer • Master your repertoire</p>
        </footer>
      </div>
    );
  }

  // OpenTrainer mode
  if (mode === 'opentrainer') {
    return (
      <div className="app">
        <header className="app-header">
          <button onClick={handleBackToModeSelect} className="back-btn">
            ← Modes
          </button>
          <span className="mode-label">OpenTrainer</span>
        </header>
        
        <main className="app-main">
          <OpenTrainer />
        </main>
        
        <footer className="app-footer">
          <p>Chess Openings Trainer • OpenTrainer Mode</p>
        </footer>
      </div>
    );
  }

  // Card Review mode
  return (
    <div className="app">
      <header className="app-header">
        <button onClick={handleBackToModeSelect} className="back-btn">
          ← Modes
        </button>
        {cardView === 'study' && (
          <>
            <button onClick={handleBackToCardPicker} className="back-btn">
              ← Cards
            </button>
            <div className="session-progress">
              <span className="progress-text">
                {state.currentIndex + 1} / {state.cards.length}
              </span>
              <div className="progress-bar">
                <div 
                  className="progress-fill"
                  style={{ width: `${((state.currentIndex + 1) / state.cards.length) * 100}%` }}
                />
              </div>
            </div>
          </>
        )}
        <span className="mode-label">Card Review</span>
      </header>

      <main className="app-main">
        {cardView === 'picker' && (
          <OpeningPicker
            openings={openings}
            onStartStudy={handleStartStudy}
            loading={openingsLoading}
          />
        )}

        {cardView === 'study' && currentCard && (
          <CardReview
            card={currentCard}
            position={state.currentPosition}
            expectedMove={state.expectedMove}
            onReview={handleReview}
            intervals={getIntervals()}
          />
        )}

        {cardView === 'complete' && (
          <SessionComplete
            stats={state.stats}
            onNewSession={handleBackToCardPicker}
            onBackToHome={handleBackToModeSelect}
          />
        )}
      </main>

      <footer className="app-footer">
        <p>Chess Openings Trainer • Spaced Repetition Learning</p>
      </footer>
    </div>
  );
}

export default App;
