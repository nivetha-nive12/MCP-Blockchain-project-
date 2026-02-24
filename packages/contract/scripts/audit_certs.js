const hre = require("hardhat");

async function main() {
    const contractAddress = "0xaf4996f745d8ad91788e3a364848c4dac0970348";
    const ABCSystem = await hre.ethers.getContractFactory("ABCSystem");
    const contract = ABCSystem.attach(contractAddress);

    const allCerts = await contract.getAllCertificates();
    console.log(`--- CERTS ON CHAIN (${allCerts.length}) ---`);
    allCerts.forEach(c => {
        console.log(`ID: ${c.id} | Course: ${c.courseName} | Domain: ${c.domain} | Branch: ${c.branch}`);
    });

    const cs = "0x8cA24e2AD06e098292E1446553E4F2882d18289c";
    const civil = "0x4ae4ba20fa932d194aed20cabc18dc08a12b850b";

    const csD = await contract.coordinators(cs);
    const cvD = await contract.coordinators(civil);

    console.log(`\nCS Coordinator (${cs}): Active=${csD.isActive}, Branch="${csD.assignedBranch}"`);
    console.log(`Civil Coordinator (${civil}): Active=${cvD.isActive}, Branch="${cvD.assignedBranch}"`);
}

main().catch(console.error);
