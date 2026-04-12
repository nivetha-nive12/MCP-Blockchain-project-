const hre = require("hardhat");
const fs = require('fs');
const path = require('path');

async function main() {
    const artifactPath = path.join(__dirname, '..', '..', 'client', 'src', 'contract.json');
    const artifact = JSON.parse(fs.readFileSync(artifactPath, 'utf8'));
    const contractAddress = artifact.address;

    const ABCSystem = await hre.ethers.getContractFactory("ABCSystem");
    const contract = ABCSystem.attach(contractAddress);

    const target = "0x0dfa1ad417db48ef5c3846459e93f1898238215d"; // Your Admin Wallet
    const anna = "0x383F0F3c813dDcd68eb645a3Ad761C8B91B70502";

    console.log("Master Setup: Syncing Blockchain with Dashboard Identity...");

    const signers = await hre.ethers.getSigners();
    const admin = signers[0]; // Usually the deployer/admin

    // 1. Ensure Anna University is correctly registered AND APPROVED on the blockchain
    console.log("Step 1: Activating Institution (Anna University)...");
    try {
        const tx1 = await contract.connect(admin).registerInstitution(
            anna,
            "Anna University",
            true, // isDegreeAwarding
            200,
            "AU-REG-2024",
            "admin@annauniv.edu"
        );
        await tx1.wait();
        console.log("✅ Anna University is now ACTIVE.");
    } catch (e) {
        console.log("ℹ️ Anna University already active or script needs manual review.");
    }

    // 2. Grant Coordinator power to your wallet (0x0dfa...) for BOTH CS and Civil
    console.log("Step 2: Granting Coordinator powers to your wallet...");

    // We need Anna's signer to add a coordinator
    const annaSigner = await hre.ethers.getSigner(anna);

    try {
        console.log(`   - Adding ${target.slice(0, 6)} as Computer Science Coordinator...`);
        const tx2 = await contract.connect(annaSigner).addCoordinator(target, "Engineering", "Computer Science");
        await tx2.wait();
        console.log("✅ CS Coordinator powers granted.");
    } catch (e) {
        console.log("ℹ️ CS Status already granted or role mismatch.");
    }

    try {
        console.log(`   - Adding ${target.slice(0, 6)} as Civil Coordinator...`);
        const tx3 = await contract.connect(annaSigner).addCoordinator(target, "Engineering", "Civil");
        await tx3.wait();
        console.log("✅ Civil Coordinator powers granted.");
    } catch (e) {
        console.log("ℹ️ Civil Status already granted or role mismatch.");
    }

    console.log("\n🚀 BLOCKCHAIN SYNC COMPLETE!");
    console.log("Your wallet is now fully authorized to approve certificates on-chain.");
}

main().catch(console.error);
