/*
  Usage:
    npx hardhat run scripts/grant_coordinator.js --network ganache <CONTRACT_ADDRESS> <INSTITUTION_ADDRESS> <COORDINATOR_ADDRESS>

  Notes:
  - Run this while Ganache is running and accounts are unlocked (default).
  - The script uses the deployer signer to call `registerInstitution` (admin-only) and then
    uses the institution's unlocked account to call `addCoordinator` (onlyInstitution).
*/

const hre = require("hardhat");

async function main() {
  const args = process.argv.slice(2);
  if (args.length < 3) {
    console.log("Usage: npx hardhat run scripts/grant_coordinator.js --network ganache <CONTRACT_ADDRESS> <INSTITUTION_ADDRESS> <COORDINATOR_ADDRESS>");
    process.exit(1);
  }

  const [contractAddress, institutionAddr, coordinatorAddr] = args;
  console.log("Using", { contractAddress, institutionAddr, coordinatorAddr });

  const [admin] = await hre.ethers.getSigners();
  console.log("Admin/deployer:", await admin.getAddress());

  const abi = (await hre.artifacts.readArtifact("ABCSystem")).abi;
  const contract = new hre.ethers.Contract(contractAddress, abi, admin);

  // 1) Register institution (admin only)
  try {
    console.log(`Registering institution ${institutionAddr} as Approved (via admin)...`);
    const tx = await contract.registerInstitution(institutionAddr, "Anna University", true, 1000, "REG-001", "admin@uni.example");
    await tx.wait();
    console.log("Institution registered/approved.");
  } catch (e) {
    console.warn("Institution registration may have failed or already exists:", e.message || e);
  }

  // 2) Add coordinator using the institution's unlocked signer
  try {
    const provider = hre.ethers.provider;
    const instSigner = provider.getSigner(institutionAddr);
    const instContract = contract.connect(instSigner);
    console.log(`Adding coordinator ${coordinatorAddr} (domain=Engineering, branch=Computer Science) from institution account...`);
    const tx2 = await instContract.addCoordinator(coordinatorAddr, "Engineering", "Computer Science");
    await tx2.wait();
    console.log("Coordinator added and activated.");
  } catch (e) {
    console.error("Failed to add coordinator. Ensure the institution account is unlocked in Ganache and the address is correct.", e.message || e);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
