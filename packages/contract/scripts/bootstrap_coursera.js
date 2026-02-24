const hre = require("hardhat");

async function main() {
    const contractAddress = "0xaf4996f745d8ad91788e3a364848c4dac0970348";
    const courseraWallet = "0x70997970C51812dc3A010C7d01b50e0d17dc79C8";
    const userWallet = "0xada43d3261155b3bb9e1950f9f5c4aeb1cbc127f";

    const ABCSystem = await hre.ethers.getContractFactory("ABCSystem");
    const contract = ABCSystem.attach(contractAddress);

    // Use the deployer (Account #0) which is currently the NRA Admin on chain
    const signers = await hre.ethers.getSigners();
    const admin = signers[0];

    console.log("Using Admin to bootstrap Coursera:", admin.address);

    // registerInstitution is an onlyAdmin function that bypasses application
    const tx = await contract.connect(admin).registerInstitution(
        courseraWallet,
        "Coursera",
        false,
        5000,
        "COUR-REG-991",
        "compliance@coursera.org"
    );
    await tx.wait();

    console.log("✅ Coursera successfully bootstrapped and Approved on-chain!");
}

main().catch(console.error);
