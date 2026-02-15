const hre = require("hardhat");

async function main() {
    const [deployer] = await hre.ethers.getSigners();
    const userAddress = "0x0dfa1ad417db48ef5c3846459e93f1898238215d"; // From the screenshot/logs

    console.log("Funding user account:", userAddress);
    console.log("Current deployer balance:", hre.ethers.formatEther(await hre.ethers.provider.getBalance(deployer.address)));

    const tx = await deployer.sendTransaction({
        to: userAddress,
        value: hre.ethers.parseEther("100.0"), // Send 100 ETH
    });

    await tx.wait();
    console.log("Successfully sent 100 ETH to user on Localhost chain!");
    console.log("New user balance:", hre.ethers.formatEther(await hre.ethers.provider.getBalance(userAddress)));
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
