const hre = require("hardhat");

async function main() {
    console.log("Registering default institutions...");

    // The contract address from the recent deploy
    const contractAddress = require("../../client/src/contract.json").address;
    const ABCSystem = await hre.ethers.getContractFactory("ABCSystem");
    const abcSystem = ABCSystem.attach(contractAddress);

    const ANNA_UNIV = "0x383f0f3c813ddcd68eb645a3ad761c8b91b70502";
    const UDEMY = "0xba9494c1c095c0546fd6866c86eeab9378ece6b1";

    console.log(`Using contract at: ${contractAddress}`);

    try {
        const tx1 = await abcSystem.registerInstitution(ANNA_UNIV, "Anna University", true, 5000, "REG-ANNA", "admin@annauniv.edu");
        await tx1.wait();
        console.log("Anna Univ registered!");

        const tx2 = await abcSystem.registerInstitution(UDEMY, "Udemy", false, 100000, "REG-UDEMY", "admin@udemy.com");
        await tx2.wait();
        console.log("Udemy registered!");
    } catch (e) {
        console.error("Error:", e);
    }
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });
