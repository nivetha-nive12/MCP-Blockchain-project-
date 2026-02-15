const hre = require("hardhat");
const fs = require('fs');
const path = require('path');

async function main() {
    // Read address from the frontend artifact
    const artifactPath = path.join(__dirname, '..', '..', 'client', 'src', 'contract.json');
    const artifact = JSON.parse(fs.readFileSync(artifactPath, 'utf8'));
    const contractAddress = artifact.address;

    console.log("Connecting to ABCSystem contract at:", contractAddress);

    const ABCSystem = await hre.ethers.getContractFactory("ABCSystem");
    const contract = ABCSystem.attach(contractAddress);

    const learnerAddress = "0x0DFa1AD417Db48EF5C3846459E93f1898238215D";
    const signer = await hre.ethers.getSigner(learnerAddress);

    console.log(`Attempting to register learner: ${learnerAddress}`);
    try {
        const tx = await contract.connect(signer).registerLearner("Learner 0x0DFa");
        console.log("Transaction sent:", tx.hash);
        await tx.wait();
        console.log("✅ Registration successful!");
    } catch (err) {
        if (err.message.includes("already registered")) {
            console.log("✅ Already registered!");
        } else {
            console.error("❌ Registration failed:");
            console.error(err);
        }
    }
}

main().catch(console.error);
