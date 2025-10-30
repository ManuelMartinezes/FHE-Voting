"use client";

import { ReactNode } from "react";
import { MetaMaskProvider } from "@/hooks/metamask/useMetaMaskProvider";
import { MetaMaskEthersSignerProvider } from "@/hooks/metamask/useMetaMaskEthersSigner";

export function Providers({ children }: { children: ReactNode }) {
  const initialMockChains = {
    31337: "http://localhost:8545",
  } as const;

  return (
    <MetaMaskProvider>
      <MetaMaskEthersSignerProvider initialMockChains={initialMockChains}>
        {children}
      </MetaMaskEthersSignerProvider>
    </MetaMaskProvider>
  );
}


