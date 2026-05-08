import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Power, Activity, AlertTriangle } from 'lucide-react';

const ReverbEffect = ({ audioCtx, sourceNode, destinationNode }) => {
  const [fblvl, setFblvl] = useState(0.8);
  const [fco, setFco] = useState(0.1);
  const [mix, setMix] = useState(0.5);
  const [amp, setAmp] = useState(1.0);
  const [isMuted, setIsMuted] = useState(false);
  const [feedbackDetected, setFeedbackDetected] = useState(false);

  const convolverRef = useRef(null);
  const wetGainRef = useRef(null);
  const dryGainRef = useRef(null);
  const outGainRef = useRef(null);
  const analyserRef = useRef(null);
  const filterRef = useRef(null);
  const animationRef = useRef(null);

  // Generate Impulse Response based on fblvl (Size) and fco (Damping)
  const generateImpulseResponse = useCallback(() => {
    if (!audioCtx) return null;
    
    const sampleRate = audioCtx.sampleRate;
    // Size maps to length (e.g. 0.1 to 3 seconds)
    const length = Math.max(0.1, fblvl * 3.5); 
    const frames = sampleRate * length;
    const impulse = audioCtx.createBuffer(2, frames, sampleRate);
    
    const left = impulse.getChannelData(0);
    const right = impulse.getChannelData(1);
    
    // Simple exponential decay for impulse response
    for (let i = 0; i < frames; i++) {
      const decay = Math.pow(1 - i / frames, 3); // Faster decay curve
      left[i] = (Math.random() * 2 - 1) * decay;
      right[i] = (Math.random() * 2 - 1) * decay;
    }
    
    return impulse;
  }, [audioCtx, fblvl]);

  // Setup Audio Nodes
  useEffect(() => {
    if (!audioCtx || !sourceNode || !destinationNode) return;

    convolverRef.current = audioCtx.createConvolver();
    wetGainRef.current = audioCtx.createGain();
    dryGainRef.current = audioCtx.createGain();
    outGainRef.current = audioCtx.createGain();
    analyserRef.current = audioCtx.createAnalyser();
    filterRef.current = audioCtx.createBiquadFilter();

    analyserRef.current.fftSize = 256;
    
    sourceNode.connect(dryGainRef.current);
    sourceNode.connect(filterRef.current);
    
    filterRef.current.connect(convolverRef.current);
    convolverRef.current.connect(wetGainRef.current);

    dryGainRef.current.connect(outGainRef.current);
    wetGainRef.current.connect(outGainRef.current);

    outGainRef.current.connect(destinationNode);
    outGainRef.current.connect(analyserRef.current);

    return () => {
      sourceNode.disconnect(dryGainRef.current);
      sourceNode.disconnect(filterRef.current);
      dryGainRef.current.disconnect();
      filterRef.current.disconnect();
      if (convolverRef.current) convolverRef.current.disconnect();
      wetGainRef.current.disconnect();
      outGainRef.current.disconnect();
    };
  }, [audioCtx, sourceNode, destinationNode]);

  // Update IR when Size changes
  useEffect(() => {
    if (convolverRef.current) {
      convolverRef.current.buffer = generateImpulseResponse();
    }
  }, [fblvl, generateImpulseResponse]);

  // Update Filter (Damping)
  useEffect(() => {
    if (filterRef.current) {
      filterRef.current.type = 'lowpass';
      const maxFreq = 20000;
      const minFreq = 200;
      const cutoff = minFreq * Math.pow(maxFreq / minFreq, fco * 2);
      filterRef.current.frequency.value = cutoff;
    }
  }, [fco]);

  // Update Mix and Amp
  useEffect(() => {
    if (wetGainRef.current && dryGainRef.current && outGainRef.current) {
      const wetVal = Math.sin(mix * Math.PI / 2);
      const dryVal = Math.cos(mix * Math.PI / 2);
      wetGainRef.current.gain.value = wetVal;
      dryGainRef.current.gain.value = dryVal;
      
      outGainRef.current.gain.value = isMuted ? 0 : amp;
    }
  }, [mix, amp, isMuted]);

  // Feedback Detection Loop
  useEffect(() => {
    if (!analyserRef.current) return;

    const dataArray = new Float32Array(analyserRef.current.frequencyBinCount);
    
    const checkFeedback = () => {
      analyserRef.current.getFloatTimeDomainData(dataArray);
      
      let sumSquares = 0;
      for(let i = 0; i < dataArray.length; i++) {
        sumSquares += dataArray[i] * dataArray[i];
      }
      const rms = Math.sqrt(sumSquares / dataArray.length);
      
      if (rms > 0.8 && !isMuted) {
        setFeedbackDetected(true);
        setIsMuted(true);
      } else if (rms < 0.1 && feedbackDetected) {
        // Option to reset indicator but we keep it muted until manual intervention
      }

      animationRef.current = requestAnimationFrame(checkFeedback);
    };

    animationRef.current = requestAnimationFrame(checkFeedback);

    return () => {
      cancelAnimationFrame(animationRef.current);
    };
  }, [isMuted, feedbackDetected]);

  return (
    <div className={`reverb-panel ${feedbackDetected ? 'alert-state' : ''}`}>
      <div className="reverb-header">
        <h2>SPATIAL REVERB</h2>
        <div className="reverb-status">
          {feedbackDetected && <span className="alert-text"><AlertTriangle size={16}/> FEEDBACK</span>}
          <button 
            className={`mute-btn ${isMuted ? 'muted' : ''}`}
            onClick={() => {
              setIsMuted(!isMuted);
              if (isMuted) setFeedbackDetected(false);
            }}
          >
            <Power size={18} />
          </button>
        </div>
      </div>
      
      <div className="reverb-controls">
        <div className="knob-group">
          <label>SIZE (TAMAÑO)</label>
          <input 
            type="range" 
            className="modern-slider size-slider" 
            min="0" max="0.9" step="0.01" 
            value={fblvl} 
            onChange={(e) => setFblvl(Number(e.target.value))} 
          />
          <span className="val">{fblvl.toFixed(2)}</span>
        </div>

        <div className="knob-group">
          <label>DAMPING (F. AMORTIG)</label>
          <input 
            type="range" 
            className="modern-slider damp-slider" 
            min="0" max="0.5" step="0.01" 
            value={fco} 
            onChange={(e) => setFco(Number(e.target.value))} 
          />
          <span className="val">{fco.toFixed(2)}</span>
        </div>

        <div className="knob-group">
          <label>MIX (MEZCLA)</label>
          <input 
            type="range" 
            className="modern-slider mix-slider" 
            min="0" max="1" step="0.01" 
            value={mix} 
            onChange={(e) => setMix(Number(e.target.value))} 
          />
          <span className="val">{(mix * 100).toFixed(0)}%</span>
        </div>

        <div className="knob-group">
          <label>LEVEL (NIVEL)</label>
          <input 
            type="range" 
            className="modern-slider level-slider" 
            min="0" max="1" step="0.01" 
            value={amp} 
            onChange={(e) => setAmp(Number(e.target.value))} 
          />
          <span className="val">{(amp * 100).toFixed(0)}%</span>
        </div>
      </div>
    </div>
  );
};

export default ReverbEffect;
