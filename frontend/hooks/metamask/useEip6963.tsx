"use client";

import { useEffect, useState } from "react";
import type { EIP6963ProviderDetail } from "./Eip6963Types";

export function useEIP6963() {
  const [providers, setProviders] = useState<EIP6963ProviderDetail[]>([]);

  useEffect(() => {
    function handler(event: CustomEvent<EIP6963ProviderDetail>) {
      setProviders((prev) => {
        if (prev.find((p) => p.info.uuid === event.detail.info.uuid)) {
          return prev;
        }
        return [...prev, event.detail];
      });
    }

    if (typeof window !== "undefined") {
      window.addEventListener(
        "eip6963:announceProvider",
        handler as EventListener
      );
      window.dispatchEvent(new Event("eip6963:requestProvider"));
    }

    return () => {
      if (typeof window !== "undefined") {
        window.removeEventListener(
          "eip6963:announceProvider",
          handler as EventListener
        );
      }
    };
  }, []);

  return providers;
}


