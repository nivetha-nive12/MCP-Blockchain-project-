const { ethers } = require('ethers');
const fs = require('fs');

async function check() {
    try {
        const provider = new ethers.JsonRpcProvider('http://127.0.0.1:8545');
        const network = await provider.getNetwork();
        
        const rawApp = fs.readFileSync('./packages/client/src/App.jsx', 'utf8');
        const addressMatch = rawApp.match(/const\s+contractAddress\s*=\s*['"]([^'"]+)['"]/);
        
        if (!addressMatch) {
            console.log('Contract address not found in App.jsx');
            return;
        }
        
        const contractAddress = addressMatch[1];
        console.log('Contract Address:', contractAddress);
        
        const rawAbi = fs.readFileSync('./packages/contract/artifacts/contracts/ABCSystem.sol/ABCSystem.json');
        const abi = JSON.parse(rawAbi).abi;
        
        const contract = new ethers.Contract(contractAddress, abi, provider);
        
        const allInsts = await contract.getAllInstitutions();
        console.log('Total Institutions registered:', allInsts[0].length);
        
        for (let i = 0; i < allInsts[0].length; i++) {
            console.log(`- ${allInsts[0][i]} (Name: ${allInsts[1][i].name}, Status: ${allInsts[1][i].status})`);
        }
    } catch (err) {
        console.error(err);
    }
}
check();
