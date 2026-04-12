const { ethers } = require('ethers');
const fs = require('fs');

async function check() {
    try {
        const provider = new ethers.JsonRpcProvider('http://127.0.0.1:7545');
        const contractAddress = require('./packages/client/src/contract.json').address;
        
        const rawAbi = fs.readFileSync('./packages/contract/artifacts/contracts/ABCSystem.sol/ABCSystem.json');
        const abi = JSON.parse(rawAbi).abi;
        const contract = new ethers.Contract(contractAddress, abi, provider);
        
        const insts = await contract.getAllInstitutions();
        const addrs = insts[0];
        if (addrs.length > 0) {
            const firstAddr = addrs[0];
            const data = await contract.institutions(firstAddr);
            console.log('Struct format:', Array.isArray(data) ? 'Array/Result' : 'Object');
            console.log('Keys of struct:', Object.keys(data));
            console.log('typeof data.status:', typeof data.status);
            console.log('Value of data.status:', data.status);
            console.log('Value of data[1]:', data[1]);
        } else {
            console.log('No institutions registered on chain right now.');
        }
    } catch(e) { console.error('Error:', e.message); }
}
check();
