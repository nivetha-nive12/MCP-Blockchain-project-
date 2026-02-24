const hre = require("hardhat");

async function main() {
    const contractAddress = "0xaf4996f745d8ad91788e3a364848c4dac0970348";
    const ABCSystem = await hre.ethers.getContractFactory("ABCSystem");
    const contract = ABCSystem.attach(contractAddress);

    try {
        const certs = await contract.getAllCertificates();
        console.log(`Total: ${certs.length}`);
        certs.forEach((c, i) => {
            console.log(`${i + 1}: ${c.courseName} | ${c.branch} | ${c.status}`);
        });
    } catch (e) {
        console.log("Error:", e.message);
    }
}

main().catch(console.error);
