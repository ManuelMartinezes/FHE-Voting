"use client";

type SidebarProps = {
  activePage: string;
  onPageChange: (page: string) => void;
  statusMessage?: string;
  isBusy?: boolean;
};

export const Sidebar = ({ activePage, onPageChange, statusMessage, isBusy }: SidebarProps) => {
  return (
    <div className="sidebar">
      <div className="sidebar-header">
        <h1 className="sidebar-title">FHE Voting</h1>
        <p className="sidebar-subtitle">Encrypted & Private</p>
      </div>
      <nav className="sidebar-nav">
        <button
          className={`nav-item ${activePage === "dashboard" ? "active" : ""}`}
          onClick={() => onPageChange("dashboard")}
        >
          <svg className="nav-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
          </svg>
          Dashboard
        </button>
        <button
          className={`nav-item ${activePage === "create" ? "active" : ""}`}
          onClick={() => onPageChange("create")}
        >
          <svg className="nav-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Create Poll
        </button>
        <button
          className={`nav-item ${activePage === "vote" ? "active" : ""}`}
          onClick={() => onPageChange("vote")}
        >
          <svg className="nav-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
          </svg>
          Vote
        </button>
        <button
          className={`nav-item ${activePage === "results" ? "active" : ""}`}
          onClick={() => onPageChange("results")}
        >
          <svg className="nav-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
          </svg>
          Results
        </button>
      </nav>
      {statusMessage && (
        <div style={{
          padding: '16px 20px',
          borderTop: '1px solid rgba(255, 255, 255, 0.15)',
          background: 'rgba(0, 0, 0, 0.1)'
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            fontSize: '13px',
            color: 'white'
          }}>
            {isBusy && (
              <span style={{ animation: 'spin 1s linear infinite', display: 'inline-block' }}>⏳</span>
            )}
            <span style={{ 
              overflow: 'hidden', 
              textOverflow: 'ellipsis', 
              whiteSpace: 'nowrap',
              opacity: 0.95
            }}>
              {statusMessage}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

