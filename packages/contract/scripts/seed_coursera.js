const hre = require("hardhat");

async function main() {
    const contractAddress = "0xaf4996f745d8ad91788e3a364848c4dac0970348";
    const courseraWallet = "0x70997970C51812dc3A010C7d01b50e0d17dc79C8"; // Account #1

    const ABCSystem = await hre.ethers.getContractFactory("ABCSystem");
    const contract = ABCSystem.attach(contractAddress);

    // Get the signer for Account #1 (Coursera)
    const signers = await hre.ethers.getSigners();
    const courseraSigner = signers[1];

    console.log("Registering Coursera from wallet:", courseraSigner.address);

    const tx = await contract.connect(courseraSigner).applyForRegistration(
        "Coursera",
        false,
        "COUR-REG-991",
        "compliance@coursera.org",
        5000
    );
    await tx.wait();

    console.log("✅ Coursera successfully applied for registration!");
    console.log("Status on chain is now: 1 (Pending)");
}

main().catch(console.error);
