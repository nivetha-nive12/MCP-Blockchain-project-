const hre = require("hardhat");

async function main() {
    const [deployer] = await hre.ethers.getSigners();

    const learnerAddress = "0x0DFa1AD417Db48EF5C3846459E93f1898238215D";

    console.log("Funding learner account...");
    console.log("From:", deployer.address);
    console.log("To:", learnerAddress);

    // Send 10 ETH to the learner account
    const tx = await deployer.sendTransaction({
        to: learnerAddress,
        value: hre.ethers.parseEther("10.0")
    });

    await tx.wait();

    console.log("✅ Sent 10 ETH to learner account!");
    console.log("Transaction hash:", tx.hash);

    // Check balance
    const balance = await hre.ethers.provider.getBalance(learnerAddress);
    console.log("New balance:", hre.ethers.formatEther(balance), "ETH");
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });
