const hre = require("hardhat");

async function main() {
    const contractAddress = "0xaf4996f745d8ad91788e3a364848c4dac0970348";
    const ABCSystem = await hre.ethers.getContractFactory("ABCSystem");
    const contract = ABCSystem.attach(contractAddress);

    try {
        const [addrs, insts] = await contract.getAllInstitutions();
        for (let i = 0; i < addrs.length; i++) {
            console.log(`ADDR[${i}]: ${addrs[i]} NAME: ${insts[i].name}`);
        }
    } catch (e) {
        console.log("ERROR:", e.message);
    }
}

main().catch(console.error);
