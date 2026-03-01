const hre = require("hardhat");
const fs = require('fs');
const path = require('path');

async function main() {
    const artifactPath = path.join(__dirname, '..', '..', 'client', 'src', 'contract.json');
    const artifact = JSON.parse(fs.readFileSync(artifactPath, 'utf8'));
    const contractAddress = artifact.address;

    const ABCSystem = await hre.ethers.getContractFactory("ABCSystem");
    const contract = ABCSystem.attach(contractAddress);

    const annaAddress = "0x383f0f3c813ddcd68eb645a3ad761c8b91b70502";
    console.log("--- Force Approving Anna University ---");

    // Use the deployer (Account #0) who is the NRA Admin
    const [admin] = await hre.ethers.getSigners();
    console.log("Using Admin Signer:", admin.address);

    const tx = await contract.connect(admin).reviewInstitution(annaAddress, true, "Manual approval for testing");
    await tx.wait();

    console.log("✅ Anna University successfully Approved on-chain!");

    const inst = await contract.institutions(annaAddress);
    console.log("New Status:", inst.status.toString());
}

main().catch(console.error);
