import type { FhevmWindowType } from "./fhevmTypes";

export function isFhevmWindowType(
  w: unknown,
  trace?: (message: string) => void
): w is FhevmWindowType {
  if (typeof window === "undefined") return false;
  if (!("relayerSDK" in window)) {
    trace?.("window.relayerSDK is not available (yet)...");
  }
  return (window as unknown as FhevmWindowType).relayerSDK !== undefined;
}

export class RelayerSDKLoader {
  #trace?: (message: string) => void;
  constructor(parameters?: { trace?: (message: string) => void }) {
    this.#trace = parameters?.trace;
  }

  async load(): Promise<boolean> {
    if (isFhevmWindowType(window, this.#trace)) {
      return true;
    }
    try {
      const mod = await import("@zama-fhe/relayer-sdk/web");
      (window as unknown as FhevmWindowType).relayerSDK = mod;
      return true;
    } catch (e) {
      this.#trace?.("Failed to load @zama-fhe/relayer-sdk/web");
      throw e;
    }
  }
}


