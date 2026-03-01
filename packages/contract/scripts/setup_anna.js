const hre = require("hardhat");
const fs = require('fs');
const path = require('path');

async function main() {
    const artifactPath = path.join(__dirname, '..', '..', 'client', 'src', 'contract.json');
    const artifact = JSON.parse(fs.readFileSync(artifactPath, 'utf8'));
    const ABCSystem = await hre.ethers.getContractFactory("ABCSystem");
    const contract = ABCSystem.attach(artifact.address);

    const annaAddress = "0x383F0F3c813dDcd68eb645a3Ad761C8B91B70502";
    console.log("Setting up Anna University...");

    const tx = await contract.registerInstitution(annaAddress, "Anna University", true, 5000, "AU-123", "admin@annauniv.edu");
    await tx.wait();
    console.log("Done");
}
main().catch(console.error);
