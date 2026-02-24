const hre = require("hardhat");

async function main() {
    const contractAddress = "0xaf4996f745d8ad91788e3a364848c4dac0970348";
    const ABCSystem = await hre.ethers.getContractFactory("ABCSystem");
    const contract = ABCSystem.attach(contractAddress);

    const nextId = await contract.nextCertificateId();
    console.log("Next ID:", nextId.toString());

    for (let i = 1; i < nextId; i++) {
        const c = await contract.certificates(i);
        console.log(`ID:${i} | Course:"${c.courseName}" | Branch:"${c.branch}" | Status:${c.status}`);
    }
}

main().catch(console.error);
