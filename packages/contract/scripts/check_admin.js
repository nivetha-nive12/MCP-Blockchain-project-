const hre = require("hardhat");

async function main() {
    const contractAddress = "0x53ADd0959Dca7D984D0d69C2E0FEc448d3620171";
    const ABCSystem = await hre.ethers.getContractFactory("ABCSystem");
    const contract = ABCSystem.attach(contractAddress);

    const nraAdmin = await contract.nraAdmin();
    console.log("Contract Address:", contractAddress);
    console.log("Current NRA Admin on Blockchain:", nraAdmin);

    const signers = await hre.ethers.getSigners();
    console.log("Available Signers (First 3):");
    for (let i = 0; i < Math.min(signers.length, 3); i++) {
        console.log(`Signer ${i}: ${signers[i].address}`);
    }
}

main().catch((error) => {
    console.error(error);
    process.exit(1);
});
