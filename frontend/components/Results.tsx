"use client";

import { useMemo, useState } from "react";
import { PollMeta } from "@/hooks/useVote";

type ResultsProps = {
  polls: PollMeta[];
  onDecrypt: (pollId: number) => Promise<void>;
  onPublish: (pollId: number) => Promise<void>;
  onRefresh: () => Promise<void>;
  decryptingPollId: number | null;
  decryptedCounts: Record<number, number[]>;
  busy: boolean;
  isConnected?: boolean;
};

export const Results = ({
  polls,
  onDecrypt,
  onPublish,
  onRefresh,
  decryptingPollId,
  decryptedCounts,
  busy,
  isConnected = true,
}: ResultsProps) => {
  const [query, setQuery] = useState("");
  if (!isConnected) {
    return (
      <div className="content-wrapper">
        <div className="page-header">
          <h1 className="page-title">Results</h1>
          <p className="page-description">Decrypt and view poll results</p>
        </div>
        <div className="card">
          <div className="empty-state">
            <div className="empty-icon">🔌</div>
            <div className="empty-text">Wallet Not Connected</div>
            <p className="muted" style={{ marginTop: '8px' }}>
              Please connect your wallet from the Dashboard to view and decrypt results.
            </p>
          </div>
        </div>
      </div>
    );
  }
  const now = Date.now() / 1000;

  const filteredPolls = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return polls;
    return polls.filter((p) =>
      p.title.toLowerCase().includes(q) ||
      p.id.toString() === q ||
      p.id.toString().includes(q)
    );
  }, [polls, query]);

  const getWinner = (poll: PollMeta, counts: number[]) => {
    let maxVotes = -1;
    let winnerIdx = -1;
    counts.forEach((count, idx) => {
      if (count > maxVotes) {
        maxVotes = count;
        winnerIdx = idx;
      }
    });
    return winnerIdx >= 0 ? { index: winnerIdx, option: poll.options[winnerIdx], votes: maxVotes } : null;
  };

  return (
    <div className="content-wrapper">
      <div className="page-header">
        <div className="row space-between" style={{ width: '100%', alignItems: 'flex-start' }}>
          <div>
            <h1 className="page-title">Results</h1>
            <p className="page-description">Decrypt and view poll results</p>
            {query && (
              <p className="text-xs muted" style={{ marginTop: 6 }}>
                Showing {filteredPolls.length} of {polls.length} poll(s)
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

      {polls.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <div className="empty-icon">📊</div>
            <div className="empty-text">No Polls Available</div>
            <p className="muted" style={{ marginTop: '8px' }}>
              Create a poll to see results here.
            </p>
          </div>
        </div>
      ) : filteredPolls.length === 0 ? (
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
          {filteredPolls.map((poll) => {
            const counts = decryptedCounts[poll.id];
            const totalVotes = counts ? counts.reduce((a, b) => a + b, 0) : 0;
            const winner = counts ? getWinner(poll, counts) : null;
            const isEnded = now > poll.endTime;
            const hasPublished = poll.resultsHash !== "0x0000000000000000000000000000000000000000000000000000000000000000";

            return (
              <div key={poll.id} className="poll-item">
                <div className="poll-header">
                  <div style={{ flex: 1 }}>
                    <div className="row" style={{ gap: 12, marginBottom: 8, flexWrap: 'wrap' }}>
                      <span className="badge">Poll #{poll.id}</span>
                      {isEnded ? (
                        <span className="badge error">Ended</span>
                      ) : (
                        <span className="badge success">Active</span>
                      )}
                      {hasPublished && (
                        <span className="badge success">Published</span>
                      )}
                    </div>
                    <h3 className="poll-title-text">{poll.title}</h3>
                    <p className="muted text-xs">
                      Created by {poll.creator.slice(0, 10)}...{poll.creator.slice(-6)}
                    </p>
                    <p className="muted text-xs">
                      End Time: {new Date(poll.endTime * 1000).toLocaleString()}
                    </p>
                  </div>
                </div>

                {!counts ? (
                  <div style={{ marginTop: 16 }}>
                    <button
                      className="btn"
                      onClick={() => onDecrypt(poll.id)}
                      disabled={decryptingPollId === poll.id}
                      style={{ width: '100%' }}
                    >
                      {decryptingPollId === poll.id ? (
                        <span>⏳ Decrypting Results...</span>
                      ) : (
                        <span>🔓 Decrypt Results</span>
                      )}
                    </button>
                    <div className="status-card" style={{ marginTop: 16, marginBottom: 0 }}>
                      <div className="status-message" style={{ fontSize: '13px' }}>
                        🔐 Results are encrypted. Click to decrypt them locally in your browser.
                      </div>
                    </div>
                  </div>
                ) : (
                  <div style={{ marginTop: 16 }}>
                    <div className="card-title" style={{ fontSize: '16px', marginBottom: 12 }}>
                      <span className="card-title-icon">📊</span>
                      Decrypted Results
                    </div>

                    {winner && totalVotes > 0 && (
                      <div className="status-card" style={{ marginBottom: 16, background: 'linear-gradient(135deg, #dcfce7, #bbf7d0)' }}>
                        <div className="status-title" style={{ color: '#166534' }}>
                          🏆 Winner: {winner.option}
                        </div>
                        <div className="status-message" style={{ color: '#15803d' }}>
                          {winner.votes} vote{winner.votes !== 1 ? 's' : ''} out of {totalVotes} total
                        </div>
                      </div>
                    )}

                    <div className="col" style={{ gap: 12 }}>
                      {poll.options.map((option, idx) => {
                        const voteCount = counts[idx] || 0;
                        const percentage = totalVotes > 0 ? (voteCount / totalVotes * 100).toFixed(1) : 0;
                        const isWinner = winner?.index === idx;

                        return (
                          <div
                            key={idx}
                            style={{
                              padding: '12px 16px',
                              background: isWinner ? '#dcfce7' : '#f9fafb',
                              border: `2px solid ${isWinner ? '#22c55e' : '#e5e7eb'}`,
                              borderRadius: '10px',
                            }}
                          >
                            <div className="row space-between" style={{ marginBottom: 8 }}>
                              <span className="font-semibold" style={{ color: '#1a1a1a' }}>
                                {isWinner && '🏆 '}{String.fromCharCode(65 + idx)}. {option}
                              </span>
                              <span className="font-bold" style={{ color: '#22c55e' }}>
                                {voteCount} vote{voteCount !== 1 ? 's' : ''}
                              </span>
                            </div>
                            <div style={{ 
                              width: '100%', 
                              height: '8px', 
                              background: '#e5e7eb', 
                              borderRadius: '4px',
                              overflow: 'hidden'
                            }}>
                              <div style={{
                                width: `${percentage}%`,
                                height: '100%',
                                background: isWinner ? 'linear-gradient(90deg, #22c55e, #16a34a)' : 'linear-gradient(90deg, #fbbf24, #f59e0b)',
                                transition: 'width 0.5s ease'
                              }} />
                            </div>
                            <span className="text-xs muted" style={{ marginTop: 4, display: 'block' }}>
                              {percentage}% of total votes
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    {!hasPublished && (
                      <button
                        className="btn secondary"
                        onClick={() => onPublish(poll.id)}
                        disabled={!counts || !isEnded || busy}
                        style={{ width: '100%', marginTop: 16 }}
                      >
                        {busy ? (
                          <span>⏳ Publishing...</span>
                        ) : (
                          <span>📤 Publish Results Hash</span>
                        )}
                      </button>
                    )}

                    {hasPublished && (
                      <div className="status-card" style={{ marginTop: 16, marginBottom: 0 }}>
                        <div className="status-title">✅ Results Published</div>
                        <div className="status-message" style={{ fontSize: '12px', wordBreak: 'break-all' }}>
                          Hash: {poll.resultsHash}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

