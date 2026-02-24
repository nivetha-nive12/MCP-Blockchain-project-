const hre = require("hardhat");

async function main() {
    const contractAddress = "0xaf4996f745d8ad91788e3a364848c4dac0970348";
    const annaUni = "0x383f0f3c813ddcd68eb645a3ad761c8b91b70502".toLowerCase();

    const ABCSystem = await hre.ethers.getContractFactory("ABCSystem");
    const contract = ABCSystem.attach(contractAddress);

    const inst = await contract.institutions(annaUni);
    console.log("Anna University Status on Chain:", inst.status);
    console.log("Expected status for review: 1 (Pending)");
}

main().catch(console.error);
