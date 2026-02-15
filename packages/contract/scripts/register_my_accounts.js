const hre = require("hardhat");

async function main() {
    const contractAddress = process.env.CONTRACT_ADDRESS || "0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512";

    console.log("Connecting to ABCSystem contract at:", contractAddress);

    const ABCSystem = await hre.ethers.getContractFactory("ABCSystem");
    const contract = ABCSystem.attach(contractAddress);

    // Get the deployer (NRA Admin)
    const [deployer] = await hre.ethers.getSigners();

    console.log("\n=== Registering YOUR Specific Accounts ===");
    console.log("NRA Admin:", deployer.address);

    // Your Anna University account
    const annaUniversityAddress = "0x383F0F3c813dDcd68eb645a3Ad761C8B91B70502";

    console.log("\n1. Registering Anna University...");
    console.log("   Address:", annaUniversityAddress);

    try {
        const tx = await contract.registerInstitution(
            annaUniversityAddress,
            "Anna University",
            true // isDegreeAwarding
        );
        await tx.wait();
        console.log("   ✅ Anna University registered successfully!");
    } catch (err) {
        if (err.message.includes("Already registered") || err.message.includes("revert")) {
            console.log("   ⚠️  Already registered (skipping)");
        } else {
            throw err;
        }
    }

    // Your Learner account
    const learnerAddress = "0x0DFa1AD417Db48EF5C3846459E93f1898238215D";

    console.log("\n2. Checking Learner Registration...");
    console.log("   Address:", learnerAddress);
    console.log("   Note: Learners must register themselves through the app");
    console.log("   (We cannot register learners on their behalf)");

    console.log("\n=== Summary ===");
    console.log("✅ Anna University account is now registered!");
    console.log("\n📋 Next Steps:");
    console.log("1. Switch to Anna University account in MetaMask:");
    console.log("   " + annaUniversityAddress);
    console.log("2. Go to Institution Dashboard");
    console.log("3. You should see 'Anna University' in the header");
    console.log("\n4. To test with learner data:");
    console.log("   a. Switch to learner account: " + learnerAddress);
    console.log("   b. Go to Learner Dashboard");
    console.log("   c. Click 'Register Now'");
    console.log("   d. Upload and submit certificates");
    console.log("   e. Switch back to Anna University to see the submissions");
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });
