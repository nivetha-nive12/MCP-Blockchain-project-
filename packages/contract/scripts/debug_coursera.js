const hre = require("hardhat");

async function main() {
    const contractAddress = "0xaf4996f745d8ad91788e3a364848c4dac0970348";
    const coursera = "0x70997970C51812dc3A010C7d01b50e0d17dc79C8".toLowerCase();

    const ABCSystem = await hre.ethers.getContractFactory("ABCSystem");
    const contract = ABCSystem.attach(contractAddress);

    const inst = await contract.institutions(coursera);
    console.log("Coursera Status on Chain:", inst.status);
}

main().catch(console.error);
