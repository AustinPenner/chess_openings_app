# Chess Openings Trainer

A spaced repetition app for memorizing chess opening lines. Built with React, TypeScript, and Vite.

## Features

- **Spaced Repetition (SM-2)**: Learn openings efficiently with Anki-style scheduling
- **Interactive Board**: Click or drag to make moves
- **7,300+ Openings**: Comprehensive database with ECO codes
- **Study as White or Black**: Practice both sides of any opening
- **Offline Support**: PWA with full offline functionality
- **Local Storage**: All data stored in IndexedDB, no account needed

## Getting Started

### Prerequisites

- Node.js 18+ 
- npm or yarn

### Installation

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

## How It Works

1. **Select Openings**: Browse by ECO code or search by name
2. **Choose Side**: Study as White or Black
3. **Review Cards**: See a position, play the correct move
4. **Get Feedback**: Correct/incorrect feedback with the expected move shown
5. **Rate Difficulty**: Again, Hard, Good, or Easy (affects scheduling)
6. **Track Progress**: Cards are scheduled for review based on your performance

## Tech Stack

- **React 18** + **TypeScript**
- **Vite** for fast builds
- **chess.js** for game logic
- **react-chessboard** for the interactive board
- **Dexie** (IndexedDB) for local persistence
- **vite-plugin-pwa** for offline support

## Data Format

The openings data (`public/data/openings.json`) contains ~7,300 positions with:

```json
{
  "eco": "B43",
  "name": "Sicilian Defense: Kan Variation, Knight Variation",
  "pgn": "1. e4 c5 2. Nf3 e6 3. d4 cxd4 4. Nxd4 a6 5. Nc3",
  "uci": "e2e4 c7c5 g1f3 e7e6 d2d4 c5d4 f3d4 a7a6 b1c3",
  "epd": "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq -",
  "epdhash": "42684060760b73d38a1ddeac01884df4"
}
```

## Future Ideas

- [ ] Import/export progress
- [ ] Custom opening repertoires
- [ ] Statistics dashboard
- [ ] iOS app via Capacitor
- [ ] Opening explorer mode
- [ ] Engine analysis integration

## License

MIT

