const hre = require("hardhat");

async function main() {
    const contractAddress = "0xaf4996f745d8ad91788e3a364848c4dac0970348";
    const userWallet = "0xada43d3261155b3bb9e1950f9f5c4aeb1cbc127f";

    const ABCSystem = await hre.ethers.getContractFactory("ABCSystem");
    const contract = ABCSystem.attach(contractAddress);

    const admin = await contract.nraAdmin();
    console.log("CONTRACT_ADDRESS:", contractAddress);
    console.log("ACTUAL_BLOCKCHAIN_ADMIN:", admin);
    console.log("MATCH:", admin.toLowerCase() === userWallet.toLowerCase());
}

main().catch(console.error);
