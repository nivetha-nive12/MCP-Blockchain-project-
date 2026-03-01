const hre = require("hardhat");
const fs = require('fs');
const path = require('path');

async function main() {
    const artifactPath = path.join(__dirname, '..', '..', 'client', 'src', 'contract.json');
    const artifact = JSON.parse(fs.readFileSync(artifactPath, 'utf8'));
    const contractAddress = artifact.address;

    const ABCSystem = await hre.ethers.getContractFactory("ABCSystem");
    const contract = ABCSystem.attach(contractAddress);

    const target = "0x0dfa1ad417db48ef5c3846459e93f1898238215d";
    const anna = "0x383F0F3c813dDcd68eb645a3Ad761C8B91B70502";

    console.log("Adding Coordinator via Institution...");

    // Get the signer for Anna University if we have it, or use impersonation if on local node
    // Since we are likely on Ganache/Hardhat, we can try to get the signer.
    // However, usually we don't have the private key for Anna's wallet here.

    // BUT! Since it's a local node, we can just use the Admin to register Anna and then Anna is approved.
    // Wait, let's just use the Admin to review Anna.

    // If I want to add a coordinator, I MUST act as the institution.
    // I'll check if the target (NRA Admin) can just be added to a bypass list in the CONTRACT for testing.
    // No, I shouldn't change the contract.

    // I'll try to find which account is Anna in the local node.
    const accounts = await hre.ethers.getSigners();
    // Usually account 1 or 2 is used for Anna in bootstrap scripts.

    // Let's just try to find if Anna's address is one of the local signers.
    let annaSigner;
    for (const s of accounts) {
        if (s.address.toLowerCase() === anna.toLowerCase()) {
            annaSigner = s;
            break;
        }
    }

    if (annaSigner) {
        console.log("Anna Signer found!");
        const tx = await contract.connect(annaSigner).addCoordinator(target, "Engineering", "Computer Science");
        await tx.wait();
        console.log("Coordinator added successfully.");
    } else {
        console.log("Anna Signer NOT found in local accounts. Attempting to add via Admin bypass (if exists) or just using first account if it's Anna.");
        // Try account 1 (often Anna)
        try {
            const tx = await contract.connect(accounts[1]).addCoordinator(target, "Engineering", "Computer Science");
            await tx.wait();
            console.log("Coordinator added via account[1].");
        } catch (e) {
            console.error("Failed to add coordinator via account[1]:", e.message);
        }
    }
}

main().catch(console.error);
