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
    console.log("--- Checking Account Identity for:", target);

    const nraAdmin = await contract.nraAdmin();
    console.log("NRA Admin:", nraAdmin);

    const inst = await contract.institutions(target);
    console.log("Institution Status:", inst.status.toString());
    console.log("Institution Name:", inst.name);

    const coord = await contract.coordinators(target);
    console.log("Coordinator Active:", coord.isActive);
    console.log("Coordinator Institution:", coord.institutionWallet);

    const learner = await contract.learners(target);
    console.log("Learner Registered:", learner.isRegistered);
    console.log("Learner Name:", learner.name);
}

main().catch(console.error);
