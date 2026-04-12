const hre = require("hardhat");

async function main() {
    // Get the current deployed contract address from the shared contract.json
    const ContractArtifact = require("../../client/src/contract.json");
    const contractAddress = ContractArtifact.address;
    const userWallet = "0xada43d3261155b3bb9e1950f9f5c4aeb1cbc127f";

    console.log("Connecting to ABCSystem contract at:", contractAddress);

    // Get the contract
    let contract;
    try {
        const ABCSystem = await hre.ethers.getContractFactory("ABCSystem");
        contract = ABCSystem.attach(contractAddress);
        console.log("Successfully attached to contract.");
    } catch (e) {
        console.error("Failed to attach to contract:", e.message);
        return;
    }

    // Get signers
    const signers = await hre.ethers.getSigners();
    if (signers.length === 0) {
        console.error("No signers found. Is the blockchain network running?");
        return;
    }

    // Deployer is usually the first account
    const deployer = signers[0];
    console.log("Using signer (Deployer):", deployer.address);

    try {
        const currentAdmin = await contract.nraAdmin();
        console.log("Current NRA Admin:", currentAdmin);

        if (currentAdmin.toLowerCase() === userWallet.toLowerCase()) {
            console.log("✅ Success: Your wallet is already the NRA Admin!");
            return;
        }

        console.log("Transferring NRA Admin role to:", userWallet);

        // Transfer admin role from deployer to user wallet
        const tx = await contract.connect(deployer).transferNraAdmin(userWallet);
        await tx.wait();

        console.log("✅ Admin role transferred successfully!");
        console.log("New NRA Admin:", await contract.nraAdmin());
    } catch (err) {
        console.error("❌ Transaction Failed:", err.message);
        console.log("\nTIP: Make sure you are running this against the correct netowrk (localhost or ganache).");
    }
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });
