const hre = require("hardhat");

async function main() {
    const [deployer] = await hre.ethers.getSigners();
    const udemy = "0xdD2FD4581271e230360230F9337D5c0430Bf44C0";

    console.log(`Funding Udemy account: ${udemy}`);
    const tx = await deployer.sendTransaction({
        to: udemy,
        value: hre.ethers.parseEther("10.0"),
    });

    await tx.wait();
    console.log("✅ Udemy account funded!");
}

main().catch(console.error);
