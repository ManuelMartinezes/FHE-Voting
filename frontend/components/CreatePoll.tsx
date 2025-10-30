"use client";

import { useState } from "react";

type CreatePollProps = {
  onCreatePoll: (title: string, options: string[], endTime: number) => Promise<void>;
  busy: boolean;
  isConnected?: boolean;
};

export const CreatePoll = ({ onCreatePoll, busy, isConnected = true }: CreatePollProps) => {
  const [title, setTitle] = useState("");
  const [options, setOptions] = useState("");
  const [durationMinutes, setDurationMinutes] = useState(10);

  if (!isConnected) {
    return (
      <div className="content-wrapper">
        <div className="page-header">
          <h1 className="page-title">Create Poll</h1>
          <p className="page-description">Create a new encrypted voting poll with custom options</p>
        </div>
        <div className="card">
          <div className="empty-state">
            <div className="empty-icon">🔌</div>
            <div className="empty-text">Wallet Not Connected</div>
            <p className="muted" style={{ marginTop: '8px' }}>
              Please connect your wallet from the Dashboard to create polls.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const handleCreate = async () => {
    const opts = options
      .split("\n")
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
    
    if (!title.trim()) {
      alert("Please enter a poll title");
      return;
    }
    
    if (opts.length < 2) {
      alert("Please enter at least 2 options");
      return;
    }
    
    const endTime = Math.floor(Date.now() / 1000) + durationMinutes * 60;
    await onCreatePoll(title, opts, endTime);
    setTitle("");
    setOptions("");
  };

  return (
    <div className="content-wrapper">
      <div className="page-header">
        <h1 className="page-title">Create Poll</h1>
        <p className="page-description">Create a new encrypted voting poll with custom options</p>
      </div>

      <div className="card">
        <div className="card-title">
          <span className="card-title-icon">✏️</span>
          Poll Details
        </div>
        <div className="col">
          <div>
            <label>Poll Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Enter your poll question"
              disabled={busy}
            />
          </div>
          <div>
            <label>Options (one per line)</label>
            <textarea
              rows={6}
              value={options}
              onChange={(e) => setOptions(e.target.value)}
              placeholder="Option A&#10;Option B&#10;Option C&#10;Option D"
              disabled={busy}
              style={{ resize: 'vertical' }}
            />
            <span className="text-xs muted">
              Enter each option on a new line. At least 2 options are required.
            </span>
          </div>
          <div>
            <label>Duration (minutes)</label>
            <input
              type="number"
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(Number(e.target.value))}
              min={1}
              disabled={busy}
            />
            <span className="text-xs muted">
              How long the poll will remain open for voting
            </span>
          </div>
        </div>
      </div>

      <button 
        className="btn secondary" 
        onClick={handleCreate} 
        disabled={busy}
        style={{ width: '100%', fontSize: '16px', padding: '14px' }}
      >
        {busy ? (
          <span>⏳ Creating Poll...</span>
        ) : (
          <span>🚀 Create Poll</span>
        )}
      </button>

      <div className="status-card">
        <div className="status-title">💡 How It Works</div>
        <div className="status-message">
          Create a poll with a title and multiple options. All votes will be encrypted using Zama FHEVM, ensuring complete privacy. After the poll ends, results can be decrypted locally.
        </div>
      </div>
    </div>
  );
};

