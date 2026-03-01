/*
  Usage:
    npx hardhat run scripts/check_coordinator.js --network ganache <CONTRACT_ADDRESS> <COORDINATOR_ADDRESS>

  This script attempts common ways to inspect coordinator state:
  - calls `isActiveCoordinator(address)` if present
  - calls `coordinators(address)` if present and prints the struct
  - falls back to listing available ABI functions so you can inspect what to call
*/

const hre = require("hardhat");

async function main() {
  const args = process.argv.slice(2);
  if (args.length < 2) {
    console.log("Usage: npx hardhat run scripts/check_coordinator.js --network ganache <CONTRACT_ADDRESS> <COORDINATOR_ADDRESS>");
    process.exit(1);
  }

  const [contractAddress, coordAddr] = args;
  console.log("Checking coordinator:", { contractAddress, coordAddr });

  const abi = (await hre.artifacts.readArtifact("ABCSystem")).abi;
  const provider = hre.ethers.provider;
  const signer = (await hre.ethers.getSigners())[0];
  const contract = new hre.ethers.Contract(contractAddress, abi, provider);

  try {
    if (typeof contract.isActiveCoordinator === "function") {
      const active = await contract.isActiveCoordinator(coordAddr);
      console.log("isActiveCoordinator =>", active);
      return;
    }
  } catch (e) {
    console.warn("isActiveCoordinator call failed:", e.message || e);
  }

  try {
    if (typeof contract.coordinators === "function") {
      const data = await contract.coordinators(coordAddr);
      console.log("coordinators(struct) =>", data);
      // Try to print common fields if they exist
      try { console.log("isActive:", data.isActive ?? data["isActive"] ?? data[2]); } catch(e){}
      try { console.log("domain:", data.domain ?? data[0]); } catch(e){}
      return;
    }
  } catch (e) {
    console.warn("coordinators() call failed:", e.message || e);
  }

  // fallback: show ABI function names to guide manual inspection
  console.log("Could not call standard coordinator inspectors. ABI functions available:");
  console.log(Object.keys(contract.interface.functions).sort().join("\n"));
  console.log("If you want, paste the ABI lines shown above and I can suggest the exact call to run.");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
