const hre = require("hardhat");

async function main() {
    const userWallet = "0xada43d3261155b3bb9e1950f9f5c4aeb1cbc127f";
    const balance = await hre.ethers.provider.getBalance(userWallet);
    console.log("Balance of", userWallet, ":", hre.ethers.formatEther(balance), "ETH");
}

main().catch(console.error);
