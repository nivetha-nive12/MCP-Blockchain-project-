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

    const nraAdmin = await contract.nraAdmin();
    console.log("NRA_ADMIN_FOUND:", nraAdmin);

    if (nraAdmin.toLowerCase() === target.toLowerCase()) {
        console.log("RESULT: TARGET_IS_NRA_ADMIN");
    } else {
        console.log("RESULT: TARGET_IS_NOT_NRA_ADMIN");
    }
}

main().catch(console.error);
