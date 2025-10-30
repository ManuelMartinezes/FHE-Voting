"use client";

import { useFhevm } from "@/fhevm/useFhevm";
import { InMemoryStringStorage } from "@/fhevm/GenericStringStorage";
import { useMetaMaskEthersSigner } from "@/hooks/metamask/useMetaMaskEthersSigner";
import { useVote } from "@/hooks/useVote";
import { useMemo, useState } from "react";
import { Sidebar } from "@/components/Sidebar";
import { Dashboard } from "@/components/Dashboard";
import { CreatePoll } from "@/components/CreatePoll";
import { VotePage } from "@/components/VotePage";
import { Results } from "@/components/Results";

export default function Page() {
  const [activePage, setActivePage] = useState("dashboard");
  const [decryptingPollId, setDecryptingPollId] = useState<number | null>(null);
  const [decryptedCounts, setDecryptedCounts] = useState<Record<number, number[]>>({});

  const { storage: fhevmDecryptionSignatureStorage } = useMemo(
    () => ({ storage: new InMemoryStringStorage() }),
    []
  );

  const {
    provider,
    chainId,
    accounts,
    isConnected,
    connect,
    ethersSigner,
    ethersReadonlyProvider,
    sameChain,
    sameSigner,
    initialMockChains,
  } = useMetaMaskEthersSigner();

  const {
    instance: fhevmInstance,
    status: fhevmStatus,
    error: fhevmError,
  } = useFhevm({ provider, chainId, initialMockChains, enabled: true });

  const vote = useVote({
    instance: fhevmInstance,
    fhevmDecryptionSignatureStorage,
    eip1193Provider: provider,
    chainId,
    ethersSigner,
    ethersReadonlyProvider,
    sameChain,
    sameSigner,
  });

  const handleDecrypt = async (pollId: number) => {
    setDecryptingPollId(pollId);
    try {
      const p = vote.polls.find((x) => x.id === pollId);
      if (!p) return;
      const counts = await vote.decryptResults(p);
      if (counts) setDecryptedCounts((prev) => ({ ...prev, [pollId]: counts }));
    } finally {
      setDecryptingPollId(null);
    }
  };

  const handlePublish = async (pollId: number) => {
    const p = vote.polls.find((x) => x.id === pollId);
    if (!p) return;
    const counts = decryptedCounts[pollId];
    if (!counts) return;
    await vote.publishResultsHash(p, counts);
  };

  const renderContent = () => {
    switch (activePage) {
      case "dashboard":
        return (
          <Dashboard
            isConnected={isConnected}
            connect={connect}
            chainId={chainId}
            account={accounts?.[0]}
            contractAddress={vote.contractAddress}
            fhevmStatus={fhevmStatus}
            fhevmError={fhevmError}
            isDeployed={vote.isDeployed}
          />
        );
      case "create":
        return (
          <CreatePoll
            onCreatePoll={vote.createPoll}
            busy={vote.busy}
            isConnected={isConnected}
          />
        );
      case "vote":
        return (
          <VotePage
            polls={vote.polls}
            onVote={vote.castVote}
            onRefresh={vote.refreshPolls}
            busy={vote.busy}
            isConnected={isConnected}
          />
        );
      case "results":
        return (
          <Results
            polls={vote.polls}
            onDecrypt={handleDecrypt}
            onPublish={handlePublish}
            onRefresh={vote.refreshPolls}
            decryptingPollId={decryptingPollId}
            decryptedCounts={decryptedCounts}
            busy={vote.busy}
            isConnected={isConnected}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div className="app-layout">
      <Sidebar 
        activePage={activePage} 
        onPageChange={setActivePage}
        statusMessage={vote.message}
        isBusy={vote.busy || vote.decryptBusy}
      />
      <main className="main-content">
        {renderContent()}
      </main>
    </div>
  );
}


