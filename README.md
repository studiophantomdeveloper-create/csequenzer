# CSEC - Web Sequencer

A web-based 16-step sequencer inspired by a Cabbage/Csound implementation, rebuilt with React and the Web Audio API.

## Features

- **16-Step Grid:** Intuitive step toggling with individual visual indicators.
- **Harmonic Notes:** Each step has a vertical slider (0-12) modifying the fundamental frequency, simulating the original `kfreq * icps1` Csound logic.
- **Master Volume & Tempo:** Easily control global playback speed (10-400 BPM) and overall gain.
- **Stunning UI:** Built with modern glassmorphism, glowing accents, and dark-mode aesthetics for a premium feel.

## Tech Stack

- **React 18** for UI and state management.
- **Web Audio API** for real-time sound synthesis (oscillators and gain nodes).
- **Vite** for fast development and bundling.
- **Lucide React** for beautiful icons.

## Getting Started

### Prerequisites
- Node.js (v16+)
- npm or yarn

### Installation
1. Clone the repository or navigate to the project directory.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the development server:
   ```bash
   npm run dev
   ```
4. Open your browser and navigate to the local server URL provided by Vite (usually `http://localhost:5173`).

### Building for Production
To build the app for production deployment, run:
```bash
npm run build
```
This will create a `dist` folder with the compiled assets.

## Usage

- Click the **Play** button to start or stop the sequencer.
- Use the **Tempo** slider to adjust the speed of the sequence.
- Use the **Master** slider to adjust the output volume.
- Check or uncheck the round checkboxes to enable/disable steps.
- Adjust the vertical slider on each step to change the pitch multiplier for that step's note.
