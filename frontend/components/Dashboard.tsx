"use client";

type DashboardProps = {
  isConnected: boolean;
  connect: () => void;
  chainId?: number;
  account?: string;
  contractAddress?: string;
  fhevmStatus?: string;
  fhevmError?: unknown;
  isDeployed?: boolean;
};

export const Dashboard = ({
  isConnected,
  connect,
  chainId,
  account,
  contractAddress,
  fhevmStatus,
  fhevmError,
  isDeployed,
}: DashboardProps) => {
  if (!isConnected) {
    return (
      <div className="connect-container">
        <div className="connect-icon">
          <svg width="48" height="48" fill="white" viewBox="0 0 24 24">
            <path d="M21 18v1a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h14a2 2 0 012 2v1M9 12h10m0 0l-3-3m3 3l-3 3" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none" />
          </svg>
        </div>
        <h2 className="connect-title">Welcome to FHE Voting</h2>
        <p className="connect-description">
          Connect your MetaMask wallet to start creating and participating in fully encrypted polls powered by Zama FHEVM.
        </p>
        <button className="btn" onClick={connect}>
          Connect Wallet
        </button>
      </div>
    );
  }

  if (isDeployed === false) {
    return (
      <div className="content-wrapper">
        <div className="page-header">
          <h1 className="page-title">Dashboard</h1>
          <p className="page-description">Overview of your connection and contract status</p>
        </div>
        <div className="card">
          <div className="card-title">
            <span className="card-title-icon">⚠️</span>
            Contract Not Deployed
          </div>
          <p className="muted">
            The Vote contract is not deployed for the current chain (chainId={chainId}). Please switch to a supported network.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="content-wrapper">
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-description">Overview of your connection and contract status</p>
      </div>

      <div className="card">
        <div className="card-title">
          <span className="card-title-icon">🔗</span>
          Network Connection
        </div>
        <div className="col" style={{ gap: 8 }}>
          <div className="row space-between">
            <span className="muted">Chain ID</span>
            <span className="badge success">{chainId}</span>
          </div>
          <div className="row space-between">
            <span className="muted">Connected Account</span>
            <span className="text-sm font-semibold" style={{ fontFamily: 'monospace' }}>
              {account?.slice(0, 10)}...{account?.slice(-8)}
            </span>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-title">
          <span className="card-title-icon">🔐</span>
          FHEVM Status
        </div>
        <div className="col" style={{ gap: 8 }}>
          <div className="row space-between">
            <span className="muted">Status</span>
            <span className={`badge ${fhevmStatus === "ready" ? "success" : "warning"}`}>
              {fhevmStatus || "Loading..."}
            </span>
          </div>
          {!!fhevmError && (
            <div className="row">
              <span className="text-sm" style={{ color: '#dc2626' }}>
                Error: {String(fhevmError)}
              </span>
            </div>
          )}
        </div>
      </div>

      <div className="card">
        <div className="card-title">
          <span className="card-title-icon">📋</span>
          Vote Contract
        </div>
        <div className="col" style={{ gap: 8 }}>
          <div className="row space-between" style={{ alignItems: 'flex-start' }}>
            <span className="muted">Contract Address</span>
            <span className="text-sm font-semibold" style={{ fontFamily: 'monospace', wordBreak: 'break-all', textAlign: 'right' }}>
              {contractAddress}
            </span>
          </div>
          <div className="row space-between">
            <span className="muted">Status</span>
            <span className="badge success">Deployed</span>
          </div>
        </div>
      </div>

      <div className="status-card">
        <div className="status-title">ℹ️ Ready to Use</div>
        <div className="status-message">
          Your wallet is connected and the FHEVM is ready. You can now create polls, vote, and decrypt results.
        </div>
      </div>
    </div>
  );
};

