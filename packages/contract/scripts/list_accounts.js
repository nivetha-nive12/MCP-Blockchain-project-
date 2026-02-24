const hre = require("hardhat");

async function main() {
    const signers = await hre.ethers.getSigners();
    console.log(`Found ${signers.length} signers:`);
    signers.forEach((s, i) => {
        console.log(`Account #${i}: ${s.address}`);
    });
}

main().catch(console.error);
