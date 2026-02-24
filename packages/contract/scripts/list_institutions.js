const hre = require("hardhat");

async function main() {
    const contractAddress = "0xaf4996f745d8ad91788e3a364848c4dac0970348";
    const ABCSystem = await hre.ethers.getContractFactory("ABCSystem");
    const contract = ABCSystem.attach(contractAddress);

    const [addrs, insts] = await contract.getAllInstitutions();
    console.log(`Found ${insts.length} institutions:`);
    insts.forEach((inst, i) => {
        console.log(`- ${inst.name} (${addrs[i]}): Status=${inst.status}`);
    });
}

main().catch(console.error);
