const hre = require("hardhat");

async function main() {
    const contractAddress = "0xaf4996f745d8ad91788e3a364848c4dac0970348";
    const ABCSystem = await hre.ethers.getContractFactory("ABCSystem");
    const contract = ABCSystem.attach(contractAddress);

    const c1 = await contract.certificates(1);
    console.log("Cert #1 Details:");
    console.log(`- Course: "${c1.courseName}"`);
    console.log(`- Institution: "${c1.institutionName}"`);
    console.log(`- Domain: "${c1.domain}"`);
    console.log(`- Branch: "${c1.branch}"`);

    const c3 = await contract.certificates(3);
    console.log("\nCert #3 Details:");
    console.log(`- Course: "${c3.courseName}"`);
    console.log(`- Institution: "${c3.institutionName}"`);
    console.log(`- Domain: "${c3.domain}"`);
    console.log(`- Branch: "${c3.branch}"`);
}

main().catch(console.error);
