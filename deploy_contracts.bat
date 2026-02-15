@echo off
:: This script deploys contracts and prints guidance for Ganache users.
echo If you are using Ganache, please start Ganache (GUI or `npx ganache -p 7545`) before running this script.
echo In MetaMask add a Custom RPC with URL http://127.0.0.1:7545 and Chain ID 5777, then switch to it.

echo Starting Hardhat Node (used for local Hardhat network)...
start "Hardhat Node" cmd /k "cd packages\contract && npm run node"

echo Waiting for node to initialize...
timeout /t 8

echo Deploying Contracts...
cd packages\contract
call npx hardhat run scripts/deploy.js --network localhost
echo.
echo Keep the "Hardhat Node" window OPEN (or your Ganache window if using Ganache).
echo Copy the "Contract Address" from above to your frontend config or see packages\client\.env.development
echo.
pause
