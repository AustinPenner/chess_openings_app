import { useState, useMemo } from 'react';
import type { Opening } from '../types';

interface OpeningPickerProps {
  openings: Opening[];
  onStartStudy: (selectedOpenings: Opening[], studyAs: 'white' | 'black') => void;
  loading: boolean;
}

// ECO code categories
const ECO_CATEGORIES = [
  { code: 'A', name: 'Flank Openings', description: 'English, Réti, Bird, etc.' },
  { code: 'B', name: 'Semi-Open Games', description: 'Sicilian, French, Caro-Kann, etc.' },
  { code: 'C', name: 'Open Games', description: 'Italian, Spanish, King\'s Gambit, etc.' },
  { code: 'D', name: 'Closed Games', description: 'Queen\'s Gambit, Slav, etc.' },
  { code: 'E', name: 'Indian Defenses', description: 'King\'s Indian, Nimzo-Indian, etc.' }
];

export function OpeningPicker({ openings, onStartStudy, loading }: OpeningPickerProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedEco, setSelectedEco] = useState<string | null>(null);
  const [selectedOpenings, setSelectedOpenings] = useState<Set<string>>(new Set());
  const [studyAs, setStudyAs] = useState<'white' | 'black'>('white');
  const [cardsPerSession, setCardsPerSession] = useState(20);

  // Filter openings based on search and ECO selection
  const filteredOpenings = useMemo(() => {
    let filtered = openings;
    
    if (selectedEco) {
      filtered = filtered.filter(o => o.eco.startsWith(selectedEco));
    }
    
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(o => 
        o.name.toLowerCase().includes(query) ||
        o.eco.toLowerCase().includes(query)
      );
    }
    
    return filtered.slice(0, 100); // Limit for performance
  }, [openings, selectedEco, searchQuery]);

  // Group filtered openings by ECO prefix for display
  const groupedOpenings = useMemo(() => {
    const groups: Record<string, Opening[]> = {};
    for (const opening of filteredOpenings) {
      const prefix = opening.eco.slice(0, 2); // e.g., "B4" from "B43"
      if (!groups[prefix]) {
        groups[prefix] = [];
      }
      groups[prefix].push(opening);
    }
    return groups;
  }, [filteredOpenings]);

  const toggleOpening = (epdhash: string) => {
    const newSelected = new Set(selectedOpenings);
    if (newSelected.has(epdhash)) {
      newSelected.delete(epdhash);
    } else {
      newSelected.add(epdhash);
    }
    setSelectedOpenings(newSelected);
  };

  const selectAll = () => {
    const newSelected = new Set(filteredOpenings.map(o => o.epdhash));
    setSelectedOpenings(newSelected);
  };

  const clearSelection = () => {
    setSelectedOpenings(new Set());
  };

  const handleStartStudy = () => {
    const selected = openings.filter(o => selectedOpenings.has(o.epdhash));
    if (selected.length === 0) {
      // If nothing selected, use all filtered
      onStartStudy(filteredOpenings, studyAs);
    } else {
      onStartStudy(selected, studyAs);
    }
  };

  if (loading) {
    return (
      <div className="opening-picker loading">
        <div className="loading-spinner"></div>
        <p>Loading openings database...</p>
      </div>
    );
  }

  return (
    <div className="opening-picker">
      <div className="picker-header">
        <h1>Chess Openings Trainer</h1>
        <p className="subtitle">Select openings to study</p>
      </div>

      <div className="picker-controls">
        <div className="search-section">
          <input
            type="text"
            placeholder="Search openings..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="search-input"
          />
        </div>

        <div className="eco-filters">
          <button
            className={`eco-btn ${selectedEco === null ? 'active' : ''}`}
            onClick={() => setSelectedEco(null)}
          >
            All
          </button>
          {ECO_CATEGORIES.map(cat => (
            <button
              key={cat.code}
              className={`eco-btn ${selectedEco === cat.code ? 'active' : ''}`}
              onClick={() => setSelectedEco(cat.code)}
              title={cat.description}
            >
              {cat.code}
            </button>
          ))}
        </div>

        <div className="study-options">
          <div className="option-group">
            <label>Study as:</label>
            <div className="toggle-buttons">
              <button
                className={`toggle-btn ${studyAs === 'white' ? 'active' : ''}`}
                onClick={() => setStudyAs('white')}
              >
                ♔ White
              </button>
              <button
                className={`toggle-btn ${studyAs === 'black' ? 'active' : ''}`}
                onClick={() => setStudyAs('black')}
              >
                ♚ Black
              </button>
            </div>
          </div>

          <div className="option-group">
            <label>Cards per session:</label>
            <input
              type="number"
              min={5}
              max={100}
              value={cardsPerSession}
              onChange={(e) => setCardsPerSession(Number(e.target.value))}
              className="cards-input"
            />
          </div>
        </div>
      </div>

      <div className="selection-actions">
        <span className="selection-count">
          {selectedOpenings.size > 0 
            ? `${selectedOpenings.size} selected`
            : `${filteredOpenings.length} openings shown`}
        </span>
        <div className="action-buttons">
          <button onClick={selectAll} className="btn btn-small">Select All</button>
          <button onClick={clearSelection} className="btn btn-small">Clear</button>
        </div>
      </div>

      <div className="openings-list">
        {Object.entries(groupedOpenings).map(([prefix, opList]) => (
          <div key={prefix} className="eco-group">
            <h3 className="eco-group-header">{prefix}</h3>
            {opList.map(opening => (
              <div
                key={opening.epdhash}
                className={`opening-item ${selectedOpenings.has(opening.epdhash) ? 'selected' : ''}`}
                onClick={() => toggleOpening(opening.epdhash)}
              >
                <span className="opening-eco">{opening.eco}</span>
                <span className="opening-name">{opening.name}</span>
                <span className="opening-pgn">{opening.pgn}</span>
              </div>
            ))}
          </div>
        ))}
      </div>

      <div className="start-section">
        <button 
          onClick={handleStartStudy} 
          className="btn btn-primary btn-large"
          disabled={filteredOpenings.length === 0}
        >
          Start Studying
          <span className="btn-detail">
            {selectedOpenings.size > 0 
              ? `${selectedOpenings.size} openings`
              : `${Math.min(cardsPerSession, filteredOpenings.length)} cards`}
          </span>
        </button>
      </div>
    </div>
  );
}

