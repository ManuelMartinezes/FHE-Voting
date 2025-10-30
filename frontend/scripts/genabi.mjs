import { execSync } from "child_process";
import * as fs from "fs";
import * as path from "path";

const CONTRACT_NAME = "Vote";

// relative path to backend
const rel = "../backend";

// output directory in frontend
const outdir = path.resolve("./abi");

if (!fs.existsSync(outdir)) {
  fs.mkdirSync(outdir);
}

const dir = path.resolve(rel);
const dirname = path.basename(dir);

const line =
  "\n===================================================================\n";

if (!fs.existsSync(dir)) {
  console.error(
    `${line}Unable to locate ${rel}. Expecting <root>/Vote/${dirname}${line}`
  );
  process.exit(1);
}

if (!fs.existsSync(outdir)) {
  console.error(`${line}Unable to locate ${outdir}.${line}`);
  process.exit(1);
}

const deploymentsDir = path.join(dir, "deployments");

function deployOnHardhatNode() {
  if (process.platform === "win32") {
    // Not supported on Windows
    return;
  }
  try {
    execSync(`npm run deploy:localhost`, {
      cwd: path.resolve(rel),
      stdio: "inherit",
    });
  } catch (e) {
    console.error(`${line}Script execution failed: ${e}${line}`);
    process.exit(1);
  }
}

function readDeployment(chainName, chainId, contractName, optional) {
  const chainDeploymentDir = path.join(deploymentsDir, chainName);

  if (!fs.existsSync(chainDeploymentDir) && chainId === 31337) {
    // Try to auto-deploy the contract on hardhat node!
    deployOnHardhatNode();
  }

  if (!fs.existsSync(chainDeploymentDir)) {
    console.error(
      `${line}Unable to locate '${chainDeploymentDir}' directory.\n\n1. Goto '${dirname}' directory\n2. Run 'npx hardhat deploy --network ${chainName}'.${line}`
    );
    if (!optional) {
      process.exit(1);
    }
    return undefined;
  }

  const jsonString = fs.readFileSync(
    path.join(chainDeploymentDir, `${contractName}.json`),
    "utf-8"
  );

  const obj = JSON.parse(jsonString);
  obj.chainId = chainId;

  return obj;
}

// Prefer Sepolia if available; localhost is optional as well
let deployLocalhost = readDeployment("localhost", 31337, CONTRACT_NAME, true /* optional */);
let deploySepolia = readDeployment("sepolia", 11155111, CONTRACT_NAME, true /* optional */);

if (!deployLocalhost && !deploySepolia) {
  // Fallback: use compiled artifact ABI when no deployments are available
  try {
    const artifactPath = path.join(dir, "artifacts", "contracts", `${CONTRACT_NAME}.sol`, `${CONTRACT_NAME}.json`);
    if (!fs.existsSync(artifactPath)) {
      throw new Error(`Artifact not found at ${artifactPath}`);
    }
    const artifactJson = JSON.parse(fs.readFileSync(artifactPath, "utf-8"));
    const artifactAbi = artifactJson.abi;
    if (!artifactAbi) {
      throw new Error(`ABI missing in artifact ${artifactPath}`);
    }
    // Create zero-address entries with ABI sourced from artifacts
    // @ts-ignore - JS file, no TS checking
    deployLocalhost = { abi: artifactAbi, address: "0x0000000000000000000000000000000000000000" };
    // @ts-ignore - JS file, no TS checking
    deploySepolia = { abi: artifactAbi, address: "0x0000000000000000000000000000000000000000" };
    console.log(`${line}Using ABI from artifacts as no deployments were found.${line}`);
  } catch (e) {
    console.error(
      `${line}Unable to locate any deployment and failed to read artifacts. Please compile backend and/or deploy to either 'sepolia' or 'localhost' first.\nReason: ${String(e)}${line}`
    );
    process.exit(1);
  }
}

// Normalize missing sides to zero-address with existing ABI
if (!deploySepolia && deployLocalhost) {
  deploySepolia = { abi: deployLocalhost.abi, address: "0x0000000000000000000000000000000000000000" };
}
if (!deployLocalhost && deploySepolia) {
  // Mirror ABI from sepolia; keep localhost address zero
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const _abi = deploySepolia.abi;
  // Construct a pseudo object to reuse below code uniformly
  // @ts-ignore - this is a JS script, type hints for clarity only
  deployLocalhost = { abi: _abi, address: "0x0000000000000000000000000000000000000000" };
}

// If both exist, ensure ABI match
if (deployLocalhost && deploySepolia) {
  if (JSON.stringify(deployLocalhost.abi) !== JSON.stringify(deploySepolia.abi)) {
    console.error(
      `${line}Deployments on localhost and Sepolia differ. Cant use the same abi on both networks. Consider re-deploying the contracts on both networks.${line}`
    );
    process.exit(1);
  }
}

const selectedAbi = deploySepolia ? deploySepolia.abi : deployLocalhost.abi;

const tsCode = `
/*
  This file is auto-generated.
  Command: 'npm run genabi'
*/
export const ${CONTRACT_NAME}ABI = ${JSON.stringify({ abi: selectedAbi }, null, 2)} as const;
\n`;
const tsAddresses = `
/*
  This file is auto-generated.
  Command: 'npm run genabi'
*/
export const ${CONTRACT_NAME}Addresses = { 
  "11155111": { address: "${deploySepolia.address}", chainId: 11155111, chainName: "sepolia" },
  "31337": { address: "${deployLocalhost.address}", chainId: 31337, chainName: "hardhat" },
};
`;

console.log(`Generated ${path.join(outdir, `${CONTRACT_NAME}ABI.ts`)}`);
console.log(`Generated ${path.join(outdir, `${CONTRACT_NAME}Addresses.ts`)}`);

fs.writeFileSync(path.join(outdir, `${CONTRACT_NAME}ABI.ts`), tsCode, "utf-8");
fs.writeFileSync(
  path.join(outdir, `${CONTRACT_NAME}Addresses.ts`),
  tsAddresses,
  "utf-8"
);


