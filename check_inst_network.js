const { ethers } = require('ethers');
const fs = require('fs');

async function check() {
    let providers = ['http://127.0.0.1:1337', 'http://127.0.0.1:31337'];
    for(let url of providers) {
        try {
            console.log('Trying', url);
            const provider = new ethers.JsonRpcProvider(url);
            await provider.getNetwork();
            
            const rawApp = fs.readFileSync('./packages/client/src/App.jsx', 'utf8');
            const addressMatch = rawApp.match(/const\s+contractAddress\s*=\s*['"]([^'"]+)['"]/);
            
            const contractAddress = addressMatch ? addressMatch[1] : require('./packages/client/src/contract.json').address;
            
            const rawAbi = fs.readFileSync('./packages/contract/artifacts/contracts/ABCSystem.sol/ABCSystem.json');
            const abi = JSON.parse(rawAbi).abi;
            
            const contract = new ethers.Contract(contractAddress, abi, provider);
            
            const allInsts = await contract.getAllInstitutions();
            console.log('Total Institutions registered:', allInsts[0].length);
            
            for (let i = 0; i < allInsts[0].length; i++) {
                console.log(`- ${allInsts[0][i]} (Name: ${allInsts[1][i].name}, Status: ${allInsts[1][i].status})`);
            }
            return;
        } catch (err) {
            console.error(url, 'Failed', err.message);
        }
    }
}
check();
