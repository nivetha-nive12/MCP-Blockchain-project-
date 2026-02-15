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
        { name: "Anna University", address: "0x383F0F3c813dDcd68eb645a3Ad761C8B91B70502" },
        { name: "Udemy", address: "0xdd2fd4581271e230360230f9337d5c0430bf44c0" }
    ];

    console.log("\n--- Verification of Blockchain Registration ---\n");

    for (const acc of accounts) {
        try {
            const inst = await contract.institutions(acc.address);
            console.log(`Institution: ${acc.name}`);
            console.log(`Address: ${acc.address}`);
            console.log(`Is Registered: ${inst.isRegistered}`);
            console.log(`Is Degree Awarding: ${inst.isDegreeAwarding}`);
            console.log("------------------------------------------");
        } catch (err) {
            console.log(`Error checking registry for ${acc.name}:`, err.message);
        }
    }
}

main().catch(console.error);
