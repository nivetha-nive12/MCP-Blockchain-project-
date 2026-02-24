const hre = require("hardhat");

async function main() {
    const contractAddress = "0xaf4996f745d8ad91788e3a364848c4dac0970348";
    const ABCSystem = await hre.ethers.getContractFactory("ABCSystem");
    const contract = ABCSystem.attach(contractAddress);

    const allCerts = await contract.getAllCertificates();
    console.log("CERTS_DATA_START");
    allCerts.forEach(c => {
        console.log(`ID:${c.id}`);
        console.log(`INST_LEN:${c.institutionName.length}|INST_VAL:"${c.institutionName}"`);
        console.log(`DOMAIN_LEN:${c.domain.length}|DOMAIN_VAL:"${c.domain}"`);
        console.log(`BRANCH_LEN:${c.branch.length}|BRANCH_VAL:"${c.branch}"`);
        console.log(`STATUS:${c.status}`);
        console.log("---");
    });
    console.log("CERTS_DATA_END");

    const cs = "0x8cA24e2AD06e098292E1446553E4F2882d18289c";
    const coord = await contract.coordinators(cs);
    console.log(`COORD_BRANCH_LEN:${coord.assignedBranch.length}|COORD_BRANCH_VAL:"${coord.assignedBranch}"`);
    console.log(`COORD_DOMAIN_LEN:${coord.assignedDomain.length}|COORD_DOMAIN_VAL:"${coord.assignedDomain}"`);
}

main().catch(console.error);
