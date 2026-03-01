const hre = require("hardhat");
const fs = require('fs');
const path = require('path');

async function main() {
    const artifactPath = path.join(__dirname, '..', '..', 'client', 'src', 'contract.json');
    const artifact = JSON.parse(fs.readFileSync(artifactPath, 'utf8'));
    const ABCSystem = await hre.ethers.getContractFactory("ABCSystem");
    const contract = ABCSystem.attach(artifact.address);

    const targetAdmin = "0xADa43d3261155b3BB9e1950F9F5c4aeB1CBC127F";

    const currentAdminAddr = await contract.nraAdmin();
    console.log("Current NRA Admin:", currentAdminAddr);

    if (currentAdminAddr.toLowerCase() === targetAdmin.toLowerCase()) {
        console.log("NRA Admin is already the target address.");
        return;
    }

    const signers = await hre.ethers.getSigners();
    const currentAdminSigner = signers.find(s => s.address.toLowerCase() === currentAdminAddr.toLowerCase());

    if (!currentAdminSigner) {
        console.error("Could not find the current admin signer in the node. Cannot transfer.");
        return;
    }

    console.log("Transferring Admin to:", targetAdmin);
    const tx = await contract.connect(currentAdminSigner).transferNraAdmin(targetAdmin);
    await tx.wait();

    console.log("Transfer successful! New NRA Admin:", await contract.nraAdmin());
}

main().catch(console.error);
