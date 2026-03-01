const hre = require("hardhat");
const fs = require('fs');
const path = require('path');

async function main() {
    const artifactPath = path.join(__dirname, '..', '..', 'client', 'src', 'contract.json');
    const artifact = JSON.parse(fs.readFileSync(artifactPath, 'utf8'));
    const ABCSystem = await hre.ethers.getContractFactory("ABCSystem");
    const contract = ABCSystem.attach(artifact.address);

    const [addrs, insts] = await contract.getAllInstitutions();
    console.log("Registered institutions:");
    for (let i = 0; i < addrs.length; i++) {
        console.log(`- ${addrs[i]}: ${insts[i].name} (Status: ${insts[i].status})`);
    }
}

main().catch(console.error);
