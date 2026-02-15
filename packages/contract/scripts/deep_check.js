const hre = require("hardhat");
const fs = require('fs');
const path = require('path');

async function main() {
    const artifactPath = path.join(__dirname, '..', '..', 'client', 'src', 'contract.json');
    const artifact = JSON.parse(fs.readFileSync(artifactPath, 'utf8'));
    const contractAddress = artifact.address;

    const [deployer] = await hre.ethers.getSigners();
    const ABCSystem = await hre.ethers.getContractFactory("ABCSystem");
    const contract = ABCSystem.attach(contractAddress);

    const target = "0x0DFa1AD417Db48EF5C3846459E93f1898238215D";

    const inst = await contract.institutions(target);
    const learner = await contract.learners(target);

    console.log(`Checking address: ${target}`);
    console.log(`Institution isRegistered: ${inst.isRegistered}`);
    console.log(`Learner isRegistered: ${learner.isRegistered}`);

    if (!learner.isRegistered && !inst.isRegistered) {
        console.log("Attempting registration now...");
        const signer = await hre.ethers.getSigner(target);
        const tx = await contract.connect(signer).registerLearner("Nivetha");
        await tx.wait();
        console.log("✅ Successfully registered learner!");
    }
}

main().catch(console.error);
