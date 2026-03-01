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

    console.log("Setting up Coordinator for:", target);

    // Call assignCoordinator from Admin (the target itself IS the admin)
    const tx = await contract.assignCoordinator(target, "Engineering", "Computer Science", anna);
    await tx.wait();

    console.log("Success: Coordinator assigned.");

    const coord = await contract.coordinators(target);
    console.log("Status on Chain:", coord.isActive);
}

main().catch(console.error);
