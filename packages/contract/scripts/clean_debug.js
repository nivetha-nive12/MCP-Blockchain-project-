const hre = require("hardhat");

async function main() {
    const contractAddress = "0xaf4996f745d8ad91788e3a364848c4dac0970348";
    const ABCSystem = await hre.ethers.getContractFactory("ABCSystem");
    const contract = ABCSystem.attach(contractAddress);

    const allCerts = await contract.getAllCertificates();
    console.log("CERTS_START");
    allCerts.forEach(c => {
        console.log(`ID:${c.id}|INST:${c.institutionName}|BRANCH:${c.branch}|STATUS:${c.status}`);
    });
    console.log("CERTS_END");

    const cs = "0x8cA24e2AD06e098292E1446553E4F2882d18289c";
    const coord = await contract.coordinators(cs);
    console.log(`CS_COORD|ACTIVE:${coord.isActive}|BRANCH:${coord.assignedBranch}`);
}

main().catch(console.error);
