"use client";

import { ethers } from "ethers";
import {
  RefObject,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { FhevmInstance } from "@/fhevm/fhevmTypes";
import { FhevmDecryptionSignature } from "@/fhevm/FhevmDecryptionSignature";
import { GenericStringStorage } from "@/fhevm/GenericStringStorage";
import { VoteABI } from "@/abi/VoteABI";
import { VoteAddresses } from "@/abi/VoteAddresses";

export type PollMeta = {
  id: number;
  creator: `0x${string}`;
  title: string;
  endTime: number;
  finalized: boolean;
  resultsHash: string;
  options: string[];
};

type VoteContractInfo = {
  abi: typeof VoteABI.abi;
  address?: `0x${string}`;
  chainId?: number;
  chainName?: string;
};

function getVoteByChainId(chainId: number | undefined): VoteContractInfo {
  if (!chainId) {
    return { abi: VoteABI.abi };
  }
  const entry = VoteAddresses[chainId.toString() as keyof typeof VoteAddresses];
  if (!("address" in entry) || entry.address === ethers.ZeroAddress) {
    return { abi: VoteABI.abi, chainId };
  }
  return {
    address: entry?.address as `0x${string}` | undefined,
    chainId: entry?.chainId ?? chainId,
    chainName: entry?.chainName,
    abi: VoteABI.abi,
  };
}

export const useVote = (parameters: {
  instance: FhevmInstance | undefined;
  fhevmDecryptionSignatureStorage: GenericStringStorage;
  eip1193Provider: ethers.Eip1193Provider | undefined;
  chainId: number | undefined;
  ethersSigner: ethers.JsonRpcSigner | undefined;
  ethersReadonlyProvider: ethers.ContractRunner | undefined;
  sameChain: RefObject<(chainId: number | undefined) => boolean>;
  sameSigner: RefObject<
    (ethersSigner: ethers.JsonRpcSigner | undefined) => boolean
  >;
}) => {
  const {
    instance,
    fhevmDecryptionSignatureStorage,
    chainId,
    ethersSigner,
    ethersReadonlyProvider,
    sameChain,
    sameSigner,
  } = parameters;

  const [polls, setPolls] = useState<PollMeta[]>([]);
  const [message, setMessage] = useState<string>("");
  const [busy, setBusy] = useState<boolean>(false);
  const [decryptBusy, setDecryptBusy] = useState<boolean>(false);

  const voteContractRef = useRef<VoteContractInfo | undefined>(undefined);
  const busyRef = useRef<boolean>(busy);
  const decryptBusyRef = useRef<boolean>(decryptBusy);

  const vc = useMemo(() => {
    const c = getVoteByChainId(chainId);
    voteContractRef.current = c;
    if (!c.address) {
      setMessage(`Vote deployment not found for chainId=${chainId}.`);
    }
    return c;
  }, [chainId]);

  useEffect(() => {
    busyRef.current = busy;
  }, [busy]);
  useEffect(() => {
    decryptBusyRef.current = decryptBusy;
  }, [decryptBusy]);

  const isDeployed = useMemo(() => {
    if (!vc) return undefined;
    return Boolean(vc.address) && vc.address !== ethers.ZeroAddress;
  }, [vc]);

  const refreshPolls = useCallback(async () => {
    if (!vc.address || !ethersReadonlyProvider) {
      setPolls([]);
      return;
    }
    setBusy(true);
    setMessage("Refreshing polls...");
    try {
      const contract = new ethers.Contract(vc.address, vc.abi, ethersReadonlyProvider);
      const latest: bigint = await contract.currentPollId();
      const list: PollMeta[] = [];
      for (let id = 1; id <= Number(latest); id++) {
        const [creator, title, endTime, finalized, resultsHash, optionsCount] = await contract.getPollMeta(id);
        const options: string[] = await contract.getPollOptions(id);
        list.push({
          id,
          creator,
          title,
          endTime: Number(endTime),
          finalized,
          resultsHash,
          options,
        });
      }
      setPolls(list);
      setMessage(`Loaded ${list.length} poll(s)`);
    } catch (e) {
      setMessage(`refreshPolls failed: ${String(e)}`);
    } finally {
      setBusy(false);
    }
  }, [vc.address, vc.abi, ethersReadonlyProvider]);

  useEffect(() => {
    refreshPolls();
  }, [refreshPolls]);

  const createPoll = useCallback(
    async (title: string, options: string[], endTime: number) => {
      if (!vc.address || !ethersSigner) return;
      if (!title || options.length < 2) return;
      setBusy(true);
      setMessage("Create poll...");
      try {
        const contract = new ethers.Contract(vc.address, vc.abi, ethersSigner);
        const tx = await contract.createPoll(title, options, endTime);
        setMessage(`Wait for tx: ${tx.hash}...`);
        await tx.wait();
        setMessage("Poll created");
        await refreshPolls();
      } catch (e) {
        setMessage(`createPoll failed: ${String(e)}`);
      } finally {
        setBusy(false);
      }
    },
    [vc.address, vc.abi, ethersSigner, refreshPolls]
  );

  const castVote = useCallback(
    async (pollId: number, optionIndex: number) => {
      if (!vc.address || !instance || !ethersSigner) return;

      const thisChainId = chainId;
      const thisAddress = vc.address;
      const thisSigner = ethersSigner;

      setBusy(true);
      setMessage(`Encrypt vote for poll #${pollId}...`);

      const isStale = () =>
        thisAddress !== voteContractRef.current?.address ||
        !sameChain.current(thisChainId) ||
        !sameSigner.current(thisSigner);

      try {
        const input = instance.createEncryptedInput(
          thisAddress,
          thisSigner.address
        );
        input.add32(1); // enc(1)
        const enc = await input.encrypt();

        if (isStale()) {
          setMessage("Ignore vote (stale)");
          return;
        }

        setMessage(`Send vote transaction...`);
        const contract = new ethers.Contract(thisAddress, vc.abi, thisSigner);
        const tx = await contract.vote(
          pollId,
          optionIndex,
          enc.handles[0],
          enc.inputProof
        );
        setMessage(`Wait for tx: ${tx.hash}...`);
        await tx.wait();
        setMessage("Vote submitted");
        await refreshPolls();
      } catch (e) {
        setMessage(`castVote failed: ${String(e)}`);
      } finally {
        setBusy(false);
      }
    },
    [vc.address, vc.abi, instance, ethersSigner, chainId, refreshPolls, sameChain, sameSigner]
  );

  const decryptResults = useCallback(
    async (poll: PollMeta): Promise<number[] | null> => {
      if (!vc.address || !instance || !ethersSigner || !ethersReadonlyProvider) return null;
      if (poll.options.length === 0) return [];

      const thisChainId = chainId;
      const thisAddress = vc.address;
      const thisSigner = ethersSigner;
      setDecryptBusy(true);
      setMessage("Start decrypt results...");

      const isStale = () =>
        thisAddress !== voteContractRef.current?.address ||
        !sameChain.current(thisChainId) ||
        !sameSigner.current(thisSigner);

      try {
        const contractRO = new ethers.Contract(thisAddress, vc.abi, ethersReadonlyProvider);
        const handles: string[] = [];
        for (let i = 0; i < poll.options.length; i++) {
          const h = await contractRO.getEncryptedOptionCount(poll.id, i);
          handles.push(h);
        }

        const isZeroHandle = (h: string) => /^0x0+$/i.test(h);
        const nonZeroHandles = handles.filter((h) => !isZeroHandle(h));

        // If all handles are zero, return zeros directly without triggering errors
        if (nonZeroHandles.length === 0) {
          const zeros = new Array(handles.length).fill(0);
          return zeros;
        }

        const sig = await FhevmDecryptionSignature.loadOrSign(
          instance,
          [thisAddress],
          ethersSigner,
          fhevmDecryptionSignatureStorage
        );
        if (!sig) {
          setMessage("Unable to build FHEVM decryption signature");
          return null;
        }

        if (isStale()) {
          setMessage("Ignore FHEVM decryption");
          return null;
        }

        setMessage("Call FHEVM userDecrypt...");
        const pairs = nonZeroHandles.map((handle) => ({ handle, contractAddress: thisAddress }));
        const res = await instance.userDecrypt(
          pairs,
          sig.privateKey,
          sig.publicKey,
          sig.signature,
          sig.contractAddresses,
          sig.userAddress,
          sig.startTimestamp,
          sig.durationDays
        );

        const counts: number[] = handles.map((h) => (isZeroHandle(h) ? 0 : Number(res[h] ?? 0)));
        setMessage("FHEVM userDecrypt completed!");
        return counts;
      } catch (e) {
        setMessage(`decryptResults failed: ${String(e)}`);
        return null;
      } finally {
        setDecryptBusy(false);
      }
    },
    [vc.address, vc.abi, instance, ethersSigner, ethersReadonlyProvider, chainId, sameChain, sameSigner, fhevmDecryptionSignatureStorage]
  );

  const publishResultsHash = useCallback(
    async (poll: PollMeta, counts: number[]) => {
      if (!vc.address || !ethersSigner) return;
      try {
        const payload = {
          pollId: poll.id,
          title: poll.title,
          options: poll.options,
          counts,
        };
        const json = JSON.stringify(payload);
        const hash = ethers.keccak256(ethers.toUtf8Bytes(json));
        const contract = new ethers.Contract(vc.address, vc.abi, ethersSigner);
        const tx = await contract.publishResultsHash(poll.id, hash);
        setMessage(`Wait for tx: ${tx.hash}...`);
        await tx.wait();
        setMessage("Results hash published");
        await refreshPolls();
      } catch (e) {
        setMessage(`publishResultsHash failed: ${String(e)}`);
      }
    },
    [vc.address, vc.abi, ethersSigner, refreshPolls]
  );

  return {
    isDeployed,
    contractAddress: vc.address,
    polls,
    message,
    busy,
    decryptBusy,
    refreshPolls,
    createPoll,
    castVote,
    decryptResults,
    publishResultsHash,
  };
};


