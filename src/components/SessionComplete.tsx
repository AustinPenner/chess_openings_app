interface SessionCompleteProps {
  stats: {
    reviewed: number;
    correct: number;
    incorrect: number;
  };
  onNewSession: () => void;
  onBackToHome: () => void;
}

export function SessionComplete({ stats, onNewSession, onBackToHome }: SessionCompleteProps) {
  const accuracy = stats.reviewed > 0 
    ? Math.round((stats.correct / stats.reviewed) * 100) 
    : 0;

  return (
    <div className="session-complete">
      <div className="complete-icon">✓</div>
      <h2>Session Complete!</h2>
      
      <div className="stats-grid">
        <div className="stat-card">
          <span className="stat-value">{stats.reviewed}</span>
          <span className="stat-label">Cards Reviewed</span>
        </div>
        <div className="stat-card correct">
          <span className="stat-value">{stats.correct}</span>
          <span className="stat-label">Correct</span>
        </div>
        <div className="stat-card incorrect">
          <span className="stat-value">{stats.incorrect}</span>
          <span className="stat-label">Incorrect</span>
        </div>
        <div className="stat-card accuracy">
          <span className="stat-value">{accuracy}%</span>
          <span className="stat-label">Accuracy</span>
        </div>
      </div>

      <div className="complete-actions">
        <button onClick={onNewSession} className="btn btn-primary">
          Study More
        </button>
        <button onClick={onBackToHome} className="btn btn-secondary">
          Back to Home
        </button>
      </div>
    </div>
  );
}

