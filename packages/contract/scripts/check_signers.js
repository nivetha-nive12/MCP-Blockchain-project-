const hre = require("hardhat");
const fs = require('fs');

async function main() {
    const signers = await hre.ethers.getSigners();
    console.log("--- AVAILABLE SIGNERS ON NETWORK ---");
    signers.forEach((s, i) => {
        console.log(`Account ${i}: ${s.address}`);
    });
}

main().catch(console.error);
