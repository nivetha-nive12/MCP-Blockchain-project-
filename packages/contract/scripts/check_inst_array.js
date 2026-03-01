const hre = require("hardhat");
const fs = require('fs');
const path = require('path');

async function main() {
    const artifactPath = path.join(__dirname, '..', '..', 'client', 'src', 'contract.json');
    const artifact = JSON.parse(fs.readFileSync(artifactPath, 'utf8'));
    const contractAddress = artifact.address;

    const ABCSystem = await hre.ethers.getContractFactory("ABCSystem");
    const contract = ABCSystem.attach(contractAddress);

    const count = await contract.institutionAddresses.length;
    console.log("Institution addresses count:", count ? count.toString() : "undefined");

    // In Solidity, arrays don't have a .length getter if not public? 
    // Wait, institutionAddresses IS public in some contracts.

    // Let's try to fetch by index until it reverts.
    let i = 0;
    while (true) {
        try {
            const addr = await contract.institutionAddresses(i);
            console.log(`Index ${i}: ${addr}`);
            i++;
        } catch (e) {
            break;
        }
    }
    console.log(`Total institution addresses found: ${i}`);
}

main().catch(console.error);
