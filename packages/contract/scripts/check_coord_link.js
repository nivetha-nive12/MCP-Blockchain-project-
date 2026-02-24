const hre = require("hardhat");

async function main() {
    const contractAddress = "0xaf4996f745d8ad91788e3a364848c4dac0970348";
    const ABCSystem = await hre.ethers.getContractFactory("ABCSystem");
    const contract = ABCSystem.attach(contractAddress);

    const cs = "0x8cA24e2AD06e098292E1446553E4F2882d18289c";
    const coord = await contract.coordinators(cs);

    console.log("Coordinator Info:");
    console.log("- Wallet:", cs);
    console.log("- Institution Wallet:", coord.institutionWallet);
    console.log("- Domain:", coord.assignedDomain);
    console.log("- Branch:", coord.assignedBranch);
    console.log("- Active:", coord.isActive);

    if (coord.institutionWallet !== "0x0000000000000000000000000000000000000000") {
        const inst = await contract.institutions(coord.institutionWallet);
        console.log("\nInstitution Details:");
        console.log("- Name:", inst.name);
        console.log("- Status:", inst.status);
    }
}

main().catch(console.error);
