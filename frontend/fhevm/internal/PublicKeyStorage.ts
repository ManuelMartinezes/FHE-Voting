const STORAGE_PREFIX = "fhevm-public-key:";

async function getItem(key: string): Promise<string | null> {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

async function setItem(key: string, value: string): Promise<void> {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // ignore
  }
}

export async function publicKeyStorageGet(aclAddress: `0x${string}`): Promise<{
  publicKey: string;
  publicParams: string;
}> {
  const key = `${STORAGE_PREFIX}${aclAddress}`;
  const item = await getItem(key);
  if (!item) {
    return { publicKey: "", publicParams: "" };
  }
  try {
    const parsed = JSON.parse(item);
    return {
      publicKey: parsed.publicKey ?? "",
      publicParams: parsed.publicParams ?? "",
    };
  } catch {
    return { publicKey: "", publicParams: "" };
  }
}

export async function publicKeyStorageSet(
  aclAddress: `0x${string}`,
  publicKey: string,
  publicParams: string
) {
  const key = `${STORAGE_PREFIX}${aclAddress}`;
  await setItem(key, JSON.stringify({ publicKey, publicParams }));
}


