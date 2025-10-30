"use client";

import { ethers } from "ethers";
import {
  ReactNode,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useEIP6963 } from "./useEip6963";

type MetaMaskContextType = {
  provider: ethers.Eip1193Provider | undefined;
  chainId: number | undefined;
  accounts: string[] | undefined;
  isConnected: boolean;
  error: Error | undefined;
  connect: () => void;
};

const MetaMaskContext = createContext<MetaMaskContextType | undefined>(
  undefined
);

export function MetaMaskProvider({ children }: { children: ReactNode }) {
  const announcedProviders = useEIP6963();
  const provider = useMemo(() => {
    const mm = announcedProviders.find((p) => p.info.rdns.includes("metamask"));
    return mm?.provider as ethers.Eip1193Provider | undefined;
  }, [announcedProviders]);

  const [chainId, setChainId] = useState<number | undefined>(undefined);
  const [accounts, setAccounts] = useState<string[] | undefined>(undefined);
  const [isConnected, setIsConnected] = useState<boolean>(false);
  const [error, setError] = useState<Error | undefined>(undefined);

  const refresh = useCallback(async () => {
    if (!provider) return;
    try {
      const _chainId = await provider.request({ method: "eth_chainId" });
      setChainId(Number.parseInt(_chainId as string, 16));
      const _accounts = (await provider.request({ method: "eth_accounts" })) as string[];
      setAccounts(_accounts);
      setIsConnected(_accounts.length > 0);
    } catch (e) {
      setError(e as Error);
    }
  }, [provider]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    if (!provider) return;
    const onChainChanged = () => refresh();
    const onAccountsChanged = () => refresh();
    const ev = provider as unknown as {
      on?: (event: string, cb: (...args: unknown[]) => void) => void;
      removeListener?: (event: string, cb: (...args: unknown[]) => void) => void;
    };
    ev.on?.("chainChanged", onChainChanged);
    ev.on?.("accountsChanged", onAccountsChanged);
    return () => {
      ev.removeListener?.("chainChanged", onChainChanged);
      ev.removeListener?.("accountsChanged", onAccountsChanged);
    };
  }, [provider, refresh]);

  const connect = useCallback(async () => {
    if (!provider) return;
    try {
      const _accounts = (await provider.request({
        method: "eth_requestAccounts",
      })) as string[];
      setAccounts(_accounts);
      setIsConnected(_accounts.length > 0);
      await refresh();
    } catch (e) {
      setError(e as Error);
    }
  }, [provider, refresh]);

  const value = useMemo(
    () => ({ provider, chainId, accounts, isConnected, error, connect }),
    [provider, chainId, accounts, isConnected, error, connect]
  );

  return (
    <MetaMaskContext.Provider value={value}>{children}</MetaMaskContext.Provider>
  );
}

export function useMetaMask() {
  const ctx = useContext(MetaMaskContext);
  if (!ctx) throw new Error("useMetaMask must be used within MetaMaskProvider");
  return ctx;
}


