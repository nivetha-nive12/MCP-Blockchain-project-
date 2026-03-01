const hre = require("hardhat");
const fs = require('fs');
const path = require('path');

async function main() {
    const artifactPath = path.join(__dirname, '..', '..', 'client', 'src', 'contract.json');
    const artifact = JSON.parse(fs.readFileSync(artifactPath, 'utf8'));
    const ABCSystem = await hre.ethers.getContractFactory("ABCSystem");
    const contract = ABCSystem.attach(artifact.address);

    const instToReview = "0xbf28fc6471e0cf23b34baabc798b1344f3aecae0";

    const instData = await contract.institutions(instToReview);
    console.log("Inst name:", instData.name);
    console.log("Inst status:", instData.status);
    console.log("Inst wallet:", instData.wallet);
    console.log("Inst isDegree:", instData.isDegreeAwarding);
}

main().catch(console.error);
