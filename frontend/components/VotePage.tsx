"use client";

import { useMemo, useState } from "react";
import { PollMeta } from "@/hooks/useVote";

type VotePageProps = {
  polls: PollMeta[];
  onVote: (pollId: number, optionIndex: number) => Promise<void>;
  onRefresh: () => Promise<void>;
  busy: boolean;
  isConnected?: boolean;
};

export const VotePage = ({ polls, onVote, onRefresh, busy, isConnected = true }: VotePageProps) => {
  const [query, setQuery] = useState("");
  if (!isConnected) {
    return (
      <div className="content-wrapper">
        <div className="page-header">
          <h1 className="page-title">Vote</h1>
          <p className="page-description">Cast your encrypted vote on active polls</p>
        </div>
        <div className="card">
          <div className="empty-state">
            <div className="empty-icon">🔌</div>
            <div className="empty-text">Wallet Not Connected</div>
            <p className="muted" style={{ marginTop: '8px' }}>
              Please connect your wallet from the Dashboard to vote on polls.
            </p>
          </div>
        </div>
      </div>
    );
  }
  const now = Date.now() / 1000;
  const activePolls = useMemo(() => polls.filter(p => now <= p.endTime), [polls, now]);
  const filteredActivePolls = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return activePolls;
    return activePolls.filter((p) =>
      p.title.toLowerCase().includes(q) ||
      p.id.toString() === q ||
      p.id.toString().includes(q)
    );
  }, [activePolls, query]);

  return (
    <div className="content-wrapper">
      <div className="page-header">
        <div className="row space-between" style={{ width: '100%', alignItems: 'flex-start' }}>
          <div>
            <h1 className="page-title">Vote</h1>
            <p className="page-description">Cast your encrypted vote on active polls</p>
            {query && (
              <p className="text-xs muted" style={{ marginTop: 6 }}>
                Showing {filteredActivePolls.length} of {activePolls.length} poll(s)
              </p>
            )}
          </div>
          <div className="row" style={{ gap: 8 }}>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by ID or title"
              style={{ width: 260 }}
            />
            <button 
              className="btn outline btn-sm" 
              onClick={onRefresh}
              disabled={busy}
            >
              <span>🔄 Refresh</span>
            </button>
          </div>
        </div>
      </div>

      {activePolls.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <div className="empty-icon">🗳️</div>
            <div className="empty-text">No Active Polls</div>
            <p className="muted" style={{ marginTop: '8px' }}>
              There are no polls currently open for voting. Check back later or create a new poll!
            </p>
          </div>
        </div>
      ) : filteredActivePolls.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <div className="empty-icon">🔎</div>
            <div className="empty-text">No Matches</div>
            <p className="muted" style={{ marginTop: '8px' }}>
              Try a different search by poll ID (e.g., 3) or part of the title.
            </p>
          </div>
        </div>
      ) : (
        <div className="col">
          {filteredActivePolls.map((poll) => {
            const timeRemaining = poll.endTime - now;
            const minutesRemaining = Math.floor(timeRemaining / 60);
            const hoursRemaining = Math.floor(minutesRemaining / 60);
            
            let timeText = "";
            if (hoursRemaining > 0) {
              timeText = `${hoursRemaining}h ${minutesRemaining % 60}m remaining`;
            } else {
              timeText = `${minutesRemaining}m remaining`;
            }

            return (
              <div key={poll.id} className="poll-item">
                <div className="poll-header">
                  <div>
                    <div className="row" style={{ gap: 12, marginBottom: 8 }}>
                      <span className="badge">Poll #{poll.id}</span>
                      <span className="badge warning">{timeText}</span>
                    </div>
                    <h3 className="poll-title-text">{poll.title}</h3>
                    <p className="muted text-xs">
                      Created by {poll.creator.slice(0, 10)}...{poll.creator.slice(-6)}
                    </p>
                    <p className="muted text-xs">
                      Ends: {new Date(poll.endTime * 1000).toLocaleString()}
                    </p>
                  </div>
                </div>

                <div className="poll-options">
                  {poll.options.map((option, idx) => (
                    <div key={idx} className="poll-option">
                      <span className="option-name">
                        {String.fromCharCode(65 + idx)}. {option}
                      </span>
                      <button
                        className="btn btn-sm"
                        onClick={() => onVote(poll.id, idx)}
                        disabled={busy || now > poll.endTime}
                      >
                        {busy ? "⏳" : "✓ Vote"}
                      </button>
                    </div>
                  ))}
                </div>

                <div className="status-card" style={{ marginTop: 16, marginBottom: 0 }}>
                  <div className="status-message" style={{ fontSize: '13px' }}>
                    🔐 Your vote will be fully encrypted using FHEVM technology. No one can see how you voted!
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

