import React, { useState, useEffect, useRef } from 'react';
import { Play, Square, Home } from 'lucide-react';
import ReverbEffect from './ReverbEffect';

const STEPS = 16;
const BASE_FREQ = 261.626; // C4 as base frequency for 12-TET calculation

const PRESETS = {
  "Ode to Joy (Beethoven)": {
    tempo: 120,
    steps: [
      { active: true, note: 4 }, { active: true, note: 4 }, { active: true, note: 5 }, { active: true, note: 7 },
      { active: true, note: 7 }, { active: true, note: 5 }, { active: true, note: 4 }, { active: true, note: 2 },
      { active: true, note: 0 }, { active: true, note: 0 }, { active: true, note: 2 }, { active: true, note: 4 },
      { active: true, note: 4 }, { active: true, note: 2 }, { active: true, note: 2 }, { active: false, note: 2 },
    ]
  },
  "Twinkle Twinkle (Mozart)": {
    tempo: 100,
    steps: [
      { active: true, note: 0 }, { active: true, note: 0 }, { active: true, note: 7 }, { active: true, note: 7 },
      { active: true, note: 9 }, { active: true, note: 9 }, { active: true, note: 7 }, { active: false, note: 7 },
      { active: true, note: 5 }, { active: true, note: 5 }, { active: true, note: 4 }, { active: true, note: 4 },
      { active: true, note: 2 }, { active: true, note: 2 }, { active: true, note: 0 }, { active: false, note: 0 },
    ]
  },
  "Für Elise (Beethoven)": {
    tempo: 110,
    steps: [
      { active: true, note: 7 }, { active: true, note: 6 }, { active: true, note: 7 }, { active: true, note: 6 },
      { active: true, note: 7 }, { active: true, note: 2 }, { active: true, note: 5 }, { active: true, note: 3 },
      { active: true, note: 0 }, { active: false, note: 0 }, { active: false, note: 0 }, { active: false, note: 0 },
      { active: false, note: 0 }, { active: false, note: 0 }, { active: false, note: 0 }, { active: false, note: 0 },
    ]
  },
  "Spring (Vivaldi)": {
    tempo: 120,
    steps: [
      { active: true, note: 12 }, { active: true, note: 9 }, { active: true, note: 9 }, { active: true, note: 9 },
      { active: true, note: 10 }, { active: true, note: 7 }, { active: true, note: 7 }, { active: true, note: 7 },
      { active: true, note: 5 }, { active: true, note: 5 }, { active: true, note: 4 }, { active: true, note: 5 },
      { active: true, note: 7 }, { active: false, note: 7 }, { active: false, note: 7 }, { active: false, note: 7 },
    ]
  },
  "Mountain King (Grieg)": {
    tempo: 140,
    steps: [
      { active: true, note: 2 }, { active: true, note: 4 }, { active: true, note: 5 }, { active: true, note: 6 },
      { active: true, note: 7 }, { active: false, note: 7 }, { active: true, note: 4 }, { active: false, note: 4 },
      { active: true, note: 7 }, { active: false, note: 7 }, { active: true, note: 6 }, { active: false, note: 6 },
      { active: true, note: 3 }, { active: false, note: 3 }, { active: true, note: 6 }, { active: false, note: 6 },
    ]
  },
  "William Tell (Rossini)": {
    tempo: 150,
    steps: [
      { active: true, note: 5 }, { active: true, note: 5 }, { active: true, note: 5 }, { active: false, note: 5 },
      { active: true, note: 5 }, { active: true, note: 5 }, { active: true, note: 5 }, { active: false, note: 5 },
      { active: true, note: 5 }, { active: true, note: 5 }, { active: true, note: 5 }, { active: true, note: 9 },
      { active: true, note: 12 }, { active: false, note: 12 }, { active: false, note: 12 }, { active: false, note: 12 },
    ]
  }
};

const App = () => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [tempo, setTempo] = useState(PRESETS["Ode to Joy (Beethoven)"].tempo);
  const [masterVolume, setMasterVolume] = useState(0.25);
  const [currentStep, setCurrentStep] = useState(0);
  const [presetName, setPresetName] = useState("Ode to Joy (Beethoven)");
  
  // Clone the initial steps so we can mutate them independently
  const [steps, setSteps] = useState(() => 
    JSON.parse(JSON.stringify(PRESETS["Ode to Joy (Beethoven)"].steps))
  );

  const audioCtxRef = useRef(null);
  const nextNoteTimeRef = useRef(0);
  const currentStepRef = useRef(0);
  const scheduleTimerRef = useRef(null);
  const masterBusRef = useRef(null);
  const [audioCtxState, setAudioCtxState] = useState(null);
  const lookahead = 25.0; // ms
  const scheduleAheadTime = 0.1; // s

  // Initialize Web Audio API
  useEffect(() => {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    const ctx = new AudioContext();
    audioCtxRef.current = ctx;
    
    // Create master bus
    masterBusRef.current = ctx.createGain();
    masterBusRef.current.gain.value = 1.0;
    
    setAudioCtxState(ctx);

    return () => {
      if (audioCtxRef.current) {
        audioCtxRef.current.close();
      }
    };
  }, []);

  const nextNote = () => {
    const secondsPerBeat = 60.0 / tempo;
    // Advance time by a 16th note
    nextNoteTimeRef.current += 0.25 * secondsPerBeat;
    currentStepRef.current = (currentStepRef.current + 1) % STEPS;
  };

  const playNote = (time, stepIdx) => {
    const step = steps[stepIdx];
    if (step.active) {
      const osc = audioCtxRef.current.createOscillator();
      const gainNode = audioCtxRef.current.createGain();
      
      // Calculate frequency using 12-tone equal temperament (semitones offset from BASE_FREQ)
      osc.frequency.value = BASE_FREQ * Math.pow(2, step.note / 12);
      osc.type = 'square'; // Mimic vco2 (saw/square)
      
      osc.connect(gainNode);
      // Connect to master bus instead of destination directly
      gainNode.connect(masterBusRef.current);
      
      // Envelope
      gainNode.gain.setValueAtTime(0, time);
      gainNode.gain.linearRampToValueAtTime(masterVolume, time + 0.01);
      gainNode.gain.exponentialRampToValueAtTime(0.001, time + 0.15);
      
      osc.start(time);
      osc.stop(time + 0.15);
    }
  };

  const scheduler = () => {
    while (nextNoteTimeRef.current < audioCtxRef.current.currentTime + scheduleAheadTime) {
      playNote(nextNoteTimeRef.current, currentStepRef.current);
      // Update UI (React state update slightly delayed to sync visually)
      const visualStep = currentStepRef.current;
      setTimeout(() => {
        setCurrentStep(visualStep);
      }, (nextNoteTimeRef.current - audioCtxRef.current.currentTime) * 1000);
      nextNote();
    }
    scheduleTimerRef.current = setTimeout(scheduler, lookahead);
  };

  useEffect(() => {
    if (isPlaying) {
      if (audioCtxRef.current.state === 'suspended') {
        audioCtxRef.current.resume();
      }
      nextNoteTimeRef.current = audioCtxRef.current.currentTime + 0.05;
      scheduler();
    } else {
      clearTimeout(scheduleTimerRef.current);
      currentStepRef.current = 0;
      setCurrentStep(0);
    }
    return () => clearTimeout(scheduleTimerRef.current);
  }, [isPlaying, tempo, masterVolume, steps]);

  const toggleStep = (idx) => {
    const newSteps = [...steps];
    newSteps[idx].active = !newSteps[idx].active;
    setSteps(newSteps);
    setPresetName("Custom");
  };

  const changeNote = (idx, val) => {
    const newSteps = [...steps];
    newSteps[idx].note = Number(val);
    setSteps(newSteps);
    setPresetName("Custom");
  };

  const loadPreset = (e) => {
    const name = e.target.value;
    setPresetName(name);
    if (PRESETS[name]) {
      setTempo(PRESETS[name].tempo);
      setSteps(JSON.parse(JSON.stringify(PRESETS[name].steps)));
    }
  };

  return (
    <div className="app-container">
      <div className="sequencer-panel">
        <div className="header">
          <h1>CSEC SEQUENCER</h1>
          <select 
            className="preset-selector" 
            value={presetName} 
            onChange={loadPreset}
          >
            <option value="Custom" disabled>Custom</option>
            {Object.keys(PRESETS).map(p => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
        </div>

        <div className="controls-row">
          <button 
            className={`play-btn ${isPlaying ? 'playing' : ''}`}
            onClick={() => setIsPlaying(!isPlaying)}
          >
            {isPlaying ? <Square size={24} /> : <Play size={24} fill="currentColor" />}
          </button>

          <div className="flex-1 control-group">
            <div className="flex-row">
              <label className="w-full">Tempo</label>
              <span className="slider-val">{tempo}</span>
            </div>
            <input 
              type="range" 
              min="70" 
              max="150" 
              value={tempo} 
              onChange={(e) => { setTempo(Number(e.target.value)); setPresetName("Custom"); }} 
            />
          </div>

          <div className="flex-1 control-group">
            <div className="flex-row">
              <label className="w-full">Master</label>
              <span className="slider-val">{masterVolume.toFixed(2)}</span>
            </div>
            <input 
              type="range" 
              min="0" 
              max="0.5" 
              step="0.01" 
              value={masterVolume} 
              onChange={(e) => setMasterVolume(Number(e.target.value))} 
            />
          </div>
        </div>

        <div className="steps-container">
          {steps.map((step, idx) => (
            <div key={idx} className="step-column">
              <input 
                type="checkbox" 
                className={`step-checkbox ${isPlaying && currentStep === idx ? 'active-step' : ''}`}
                checked={step.active}
                onChange={() => toggleStep(idx)}
                style={{
                  '--note-color': `hsl(${step.note * 30}, 80%, 60%)`,
                  '--note-glow': `hsla(${step.note * 30}, 80%, 60%, 0.6)`
                }}
              />
              <span className="step-label">T{idx + 1}</span>
              <div className="note-slider-container">
                <input 
                  type="range" 
                  className="note-slider"
                  min="0" 
                  max="12" 
                  step="1" 
                  value={step.note} 
                  onChange={(e) => changeNote(idx, e.target.value)} 
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {audioCtxState && masterBusRef.current && (
        <ReverbEffect 
          audioCtx={audioCtxState} 
          sourceNode={masterBusRef.current} 
          destinationNode={audioCtxState.destination} 
        />
      )}

      <footer className="app-footer">
        <button className="home-btn" onClick={() => window.location.href = 'https://phantomstudio-five.vercel.app/'}>
          <Home size={20} />
        </button>
        <p className="copyright">
          @ Grull Picture Web - Derechos Reservados - Juan Sanz
        </p>
      </footer>
    </div>
  );
};

export default App;
