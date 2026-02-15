@echo off
set /p NETWORK_CHOICE="Do you want to use (H)ardhat [8545, ID 31337] or (G)anache [7545, ID 1337]? (H/G): "

if /i "%NETWORK_CHOICE%"=="G" (
    set TARGET_NETWORK=ganache
    echo Using GANACHE network...
) else (
    set TARGET_NETWORK=localhost
    echo Starting Hardhat Node...
    start "Hardhat Node" cmd /k "cd packages/contract && npm run node"
    timeout /t 8
)

echo Deploying Contracts to %TARGET_NETWORK%...
cd packages/contract
call npx hardhat run scripts/deploy.js --network %TARGET_NETWORK%
echo.

cd ../..
echo Starting Frontend...
cd packages/client
call npm run dev
echo.
pause
