const hre = require("hardhat");

async function main() {
    const contractAddress = "0xaf4996f745d8ad91788e3a364848c4dac0970348";
    const ABCSystem = await hre.ethers.getContractFactory("ABCSystem");
    const contract = ABCSystem.attach(contractAddress);

    console.log("--- SYSTEM STATUS ---");
    const admin = await contract.nraAdmin();
    console.log("NRA Admin:", admin);

    const [instAddrs, insts] = await contract.getAllInstitutions();
    console.log("\nInstitutions:", insts.length);
    insts.forEach((inst, i) => {
        console.log(`- ${inst.name} (${instAddrs[i]}): Status=${inst.status}`);
    });

    const allCerts = await contract.getAllCertificates();
    console.log("\nCertificates:", allCerts.length);
    allCerts.forEach(c => {
        console.log(`- ID: ${c.id}, Course: ${c.courseName}, Status: ${c.status}, Domain: "${c.domain}", Branch: "${c.branch}"`);
    });

    const csCoord = "0x8cA24e2AD06e098292E1446553E4F2882d18289c";
    const civilCoord = "0x4ae4ba20fa932d194aed20cabc18dc08a12b850b";

    const c1 = await contract.coordinators(csCoord);
    console.log(`\nCS Coordinator (0x8cA): Active=${c1.isActive}, Branch="${c1.assignedBranch}"`);

    const c2 = await contract.coordinators(civilCoord);
    console.log(`Civil Coordinator (0x4ae): Active=${c2.isActive}, Branch="${c2.assignedBranch}"`);
}

main().catch(console.error);
