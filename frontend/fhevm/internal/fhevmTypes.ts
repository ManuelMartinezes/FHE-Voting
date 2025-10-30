import type { FhevmInstance as FhevmInstanceFromBundle } from "@zama-fhe/relayer-sdk/bundle";

export type FhevmWindowType = Window & {
  relayerSDK: any & { __initialized__?: boolean; SepoliaConfig: any };
};

export type FhevmInstance = FhevmInstanceFromBundle;

export type FhevmLoadSDKType = () => Promise<boolean>;
export type FhevmInitSDKOptions = object | undefined;
export type FhevmInitSDKType = (
  options?: FhevmInitSDKOptions
) => Promise<boolean>;


