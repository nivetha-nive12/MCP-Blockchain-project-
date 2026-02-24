const hre = require("hardhat");

async function main() {
    const contractAddress = "0xaf4996f745d8ad91788e3a364848c4dac0970348";
    const ABCSystem = await hre.ethers.getContractFactory("ABCSystem");
    const contract = ABCSystem.attach(contractAddress);

    try {
        const nextCertId = await contract.nextCertificateId();
        console.log("Next Certificate ID:", nextCertId.toString());

        const [addrs, insts] = await contract.getAllInstitutions();
        console.log("Institutions on chain:", insts.length);

        const allCerts = await contract.getAllCertificates();
        console.log("Total Certificates on chain:", allCerts.length);
        allCerts.forEach(c => {
            console.log(`- ID: ${c.id}, Course: ${c.courseName}, Domain: ${c.domain}, Branch: ${c.branch}, Status: ${c.status}`);
        });

        const csCoord = "0x8cA24e2AD06e098292E1446553E4F2882d18289c";
        const c1 = await contract.coordinators(csCoord);
        console.log(`\nCS Coordinator (0x8cA): Active=${c1.isActive}, Branch="${c1.assignedBranch}"`);

    } catch (e) {
        console.error("FAILED to read contract. It might have been reset or address changed.", e.message);
    }
}

main().catch(console.error);
