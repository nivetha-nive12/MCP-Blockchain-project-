const hre = require("hardhat");
const fs = require('fs');
const path = require('path');

async function main() {
    const artifactPath = path.join(__dirname, '..', '..', 'client', 'src', 'contract.json');
    const artifact = JSON.parse(fs.readFileSync(artifactPath, 'utf8'));
    const contractAddress = artifact.address;

    const ABCSystem = await hre.ethers.getContractFactory("ABCSystem");
    const contract = ABCSystem.attach(contractAddress);

    const udemyAddr = "0xBA9494c1C095C0546FD6866C86Eeab9378EcE6b1";
    const inst = await contract.institutions(udemyAddr);

    console.log("Institution:", inst.name);
    console.log("Status Code:", Number(inst.status));
    console.log("Status Name:", ["Unregistered", "Pending", "Approved", "Rejected"][Number(inst.status)]);
}

main().catch(console.error);
