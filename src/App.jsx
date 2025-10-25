import React, { useState, useEffect, useRef } from "react";
import "./App.css";
// Importing icons
import { Play, Trash2, Download } from 'lucide-react';

// Define the musical terms data structure
const musicalTerms = [
    { id: 'tempo', name: 'Tempo', description: 'Speed of the music (e.g., fast, slow, 120 BPM)' },
    { id: 'pitch', name: 'Pitch', description: 'Highness or lowness of sound (e.g., high-pitched flute, deep bassline)' },
    { id: 'rhythm', name: 'Rhythm', description: 'Pattern of beats (e.g., driving rhythm, syncopated beats)' },
    { id: 'melody', name: 'Melody', description: 'Main sequence of notes (e.g., a catchy melody, simple tune)' },
    { id: 'harmony', name: 'Harmony', description: 'Combination of notes played together (e.g., rich harmonies, dissonant chords)' },
    { id: 'dynamics', name: 'Dynamics', description: 'Volume levels (e.g., soft, loud, crescendo)' },
];

function App() {
  const [prompt, setPrompt] = useState("");
  const [duration, setDuration] = useState(10);
  const [audioUrl, setAudioUrl] = useState(null);
  const [generatedAudios, setGeneratedAudios] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showDescPopup, setShowDescPopup] = useState(false);
  const [previewAudio, setPreviewAudio] = useState(null);
  const [selectedTerms, setSelectedTerms] = useState([]); // New state for checklist
  const audioRef = useRef(null);
  const canvasRef = useRef(null);

  // Dynamic waveform animation (Updated color)
  useEffect(() => {
    if (!audioUrl || !audioRef.current || !canvasRef.current) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    let animationFrameId;

    const draw = () => {
      const width = canvas.width;
      const height = canvas.height;
      ctx.clearRect(0, 0, width, height);

      const bars = 40;
      const barWidth = width / bars;
      for (let i = 0; i < bars; i++) {
        const barHeight = Math.random() * height * 0.45 + height * 0.1;
        // Waveform/Visualization: text-cyan-400 (#22d3ee)
        ctx.fillStyle = "#22d3ee"; 
        const x = i * barWidth + barWidth / 4;
        const y = height / 2 - barHeight / 2;
        ctx.fillRect(x, y, barWidth / 2, barHeight);
      }

      animationFrameId = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animationFrameId);
  }, [audioUrl]);
  
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!prompt) {
      alert("Please enter a prompt!");
      return;
    }

    setLoading(true);
    setAudioUrl(null);

    // ... (rest of handleSubmit logic remains the same)
    try {
      const response = await fetch(
        "https://5000-01k3nz9wgydsgcb03rkyh82qdx.cloudspaces.litng.ai/predict",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ prompt, duration }),
        }
      );

      if (!response.ok) throw new Error("Failed to generate music");

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      setAudioUrl(url);

      const newAudio = {
        id: Date.now(),
        prompt,
        url,
        duration,
        date: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }) + ', ' + new Date().toLocaleDateString(),
      };
      setGeneratedAudios((prev) => [newAudio, ...prev]);
    } catch (error) {
      console.error(error);
      alert("Error generating music!");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = (id) => {
    setGeneratedAudios((prev) => prev.filter((a) => a.id !== id));
    if (previewAudio && previewAudio.id === id) setPreviewAudio(null);
  };

  const closeModal = () => {
      setPreviewAudio(null);
      setShowDescPopup(false);
  }

  // New function to handle term selection
  const handleTermToggle = (id) => {
    setSelectedTerms(prev => 
        prev.includes(id) 
            ? prev.filter(termId => termId !== id) 
            : [...prev, id]
    );
  };

  // New function to apply selected terms to the prompt
  const addTermsToPrompt = () => {
      const termsString = selectedTerms
          .map(id => {
              const term = musicalTerms.find(t => t.id === id);
              return term ? term.name : '';
          })
          .filter(name => name)
          .join(', ');

      if (termsString) {
          // Append the terms to the current prompt, separated by a pipe or comma
          const newPrompt = prompt 
              ? `${prompt}, emphasis on: ${termsString}` 
              : `Music with emphasis on: ${termsString}`;
          setPrompt(newPrompt);
      }
      setSelectedTerms([]); // Clear selection after adding
      closeModal();
  };

  return (
    <div className="app-container">
      {/* Sidebar */}
      <div className="sidebar">
        <h3>Generated Files</h3>
        <div className="audio-list">
          {generatedAudios.length === 0 ? (
            <p className="no-files-msg">No files yet. Generate some music!</p>
          ) : (
            generatedAudios.map((audio) => (
              <div
                key={audio.id}
                className={`audio-item ${previewAudio && previewAudio.id === audio.id ? 'active' : ''}`}
                onClick={() => setPreviewAudio(audio)}
              >
                <Play size={16} className="play-icon" />
                <div className="audio-info">
                  <strong>{audio.prompt.length > 25 ? audio.prompt.substring(0, 22) + '...' : audio.prompt}</strong>
                  <small>{audio.date}</small>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Main UI */}
      <div className="main-content">
        <h2>AI Music Generator</h2>
        <form onSubmit={handleSubmit} className="music-form">
          <input
            type="text"
            placeholder="Describe style or mood (e.g., lo-fi chill, upbeat techno)"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            disabled={loading}
          />
          <div className="form-controls">
            <div className="duration-input-group">
              <label htmlFor="duration">Duration (seconds):</label>
              <input
                id="duration"
                type="number"
                min="5"
                max="30"
                value={duration}
                onChange={(e) => setDuration(Number(e.target.value))}
                disabled={loading}
              />
            </div>
            <button type="submit" className="generate-btn" disabled={loading}>
              {loading ? "Generating..." : "Generate Music"}
            </button>
          </div>
        </form>

        {audioUrl && (
          <div className="output-section">
            <h3 className="output-header">Generated Output</h3>
            <div className="player-card">
                <canvas ref={canvasRef} width={600} height={100} aria-label="Audio Waveform"></canvas>
                <audio ref={audioRef} controls src={audioUrl}></audio>
                <a href={audioUrl} download="generated_music.wav" className="download-btn">
                    <Download size={16} /> Download
                </a>
            </div>
          </div>
        )}

        <button type="button" className="desc-btn" onClick={() => setShowDescPopup(true)}>
          + Add Description
        </button>
      </div>

      {/* Description Popup (Now a Checklist) */}
      {showDescPopup && (
        <div className="popup-overlay" onClick={closeModal}>
          <div className="popup description-popup" onClick={(e) => e.stopPropagation()}>
            <h4>Add Musical Terms to Prompt</h4>
            <ul>
              {musicalTerms.map((term) => (
                  <li 
                      key={term.id} 
                      className={`term-item ${selectedTerms.includes(term.id) ? 'selected' : ''}`}
                      onClick={() => handleTermToggle(term.id)}
                  >
                      <span>
                          <strong>{term.name}:</strong> {term.description}
                      </span>
                      <input 
                          type="checkbox"
                          checked={selectedTerms.includes(term.id)}
                          readOnly // Controlled by the surrounding click handler
                      />
                  </li>
              ))}
            </ul>
            <div className="popup-actions">
                <button 
                    onClick={addTermsToPrompt} 
                    className="generate-btn"
                    disabled={selectedTerms.length === 0}
                >
                    Add {selectedTerms.length} Term(s) to Prompt
                </button>
                <button onClick={closeModal} className="popup-close-btn">Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* Preview Modal */}
      {previewAudio && (
        <div className="popup-overlay" onClick={closeModal}>
          <div className="popup preview-popup" onClick={(e) => e.stopPropagation()}>
            <h3>Preview: {previewAudio.prompt}</h3>
            <div className="preview-details">
                <p><strong>Duration:</strong> {previewAudio.duration}s</p>
                <p><strong>Date:</strong> {previewAudio.date}</p>
            </div>
            <audio controls src={previewAudio.url}></audio>
            <canvas className="preview-canvas" width={400} height={100}></canvas>
            <div className="popup-actions">
              <a
                href={previewAudio.url}
                download={`${previewAudio.prompt}_music.wav`}
                className="download-btn"
              >
                <Download size={16} /> Download
              </a>
              <button
                className="delete-btn"
                onClick={() => { handleDelete(previewAudio.id); closeModal(); }}
              >
                <Trash2 size={16} /> Delete
              </button>
              <button onClick={closeModal} className="popup-close-btn">Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;