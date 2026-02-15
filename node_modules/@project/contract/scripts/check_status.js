const hre = require("hardhat");
const fs = require('fs');
const path = require('path');

async function main() {
    const artifactPath = path.join(__dirname, '..', '..', 'client', 'src', 'contract.json');
    const artifact = JSON.parse(fs.readFileSync(artifactPath, 'utf8'));
    const contractAddress = artifact.address;

    const ABCSystem = await hre.ethers.getContractFactory("ABCSystem");
    const contract = ABCSystem.attach(contractAddress);

    const accounts = [
        "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266", // Deployer
        "0x0DFa1AD417Db48EF5C3846459E93f1898238215D", // Nivetha
        "0x383F0F3c813dDcd68eb645a3Ad761C8B91B70502", // Anna
    ];

    console.log("--- Checking Actual Blockchain State ---");
    console.log("Contract Address:", contractAddress);

    for (const acc of accounts) {
        const balance = await hre.ethers.provider.getBalance(acc);
        console.log(`\nAddress: ${acc}`);
        console.log(`Balance: ${hre.ethers.formatEther(balance)} ETH`);
    }
}

main().catch(console.error);
