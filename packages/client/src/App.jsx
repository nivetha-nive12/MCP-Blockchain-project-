import Header from './components/Header'
import LandingHero from './components/LandingHero'
import Roles from './pages/Roles'
import LearnerDashboard from './pages/LearnerDashboard'
import Features from './pages/Features'
import HowItWorks from './pages/HowItWorks'
import InstitutionDashboard from './pages/InstitutionDashboard'
import RegisterInstitution from './pages/RegisterInstitution.jsx'
import NRADashboard from './pages/NRADashboard.jsx'
import CoordinatorDashboard from './pages/CoordinatorDashboard'
import HandlerDashboard from './pages/HandlerDashboard'
import BankDashboard from './pages/BankDashboard'
import DegreeAwardingDashboard from './pages/DegreeAwardingDashboard'
import { CONTRACT_ADDRESS } from './config'
import ContractArtifact from './contract.json'
import { useState, useEffect } from 'react'
import { ethers } from 'ethers'

function App() {
  const [account, setAccount] = useState('')
  const [contract, setContract] = useState(null)
  const [provider, setProvider] = useState(null)
  const [wallet, setWallet] = useState(null) // Signer or wallet object
  const [route, setRoute] = useState('')
  const [copied, setCopied] = useState(false)
  const [isWrongNetwork, setIsWrongNetwork] = useState(false)

  // Initialize Wallet & Contract
  const connectWallet = async () => {
    if (!window.ethereum) {
      alert("Please install MetaMask!")
      return
    }

    try {
      const browserProvider = new ethers.BrowserProvider(window.ethereum)
      const signer = await browserProvider.getSigner()
      const address = await signer.getAddress()

      console.log("Connected account:", address)
      setAccount(address)
      setProvider(browserProvider)
      setWallet(signer)

      // Universal Localhost Check: Accept both Hardhat (31337) and Ganache (1337)
      const network = await browserProvider.getNetwork()
      const chainId = Number(network.chainId)
      const isLocal = chainId === 31337 || chainId === 1337 || chainId === 8545;

      if (!isLocal) {
        console.error(`Wrong Network: Expected local node, got ${chainId}`)
        setIsWrongNetwork(true)
      } else {
        setIsWrongNetwork(false)
        console.log("Connected to Local Ecosystem (ID:", chainId, ")")
      }

      // Initialize Contract
      const contractAddress = ContractArtifact.address || CONTRACT_ADDRESS;
      const contractABI = ContractArtifact.abi;

      if (contractAddress && contractABI && contractABI.length > 0) {
        const contractInstance = new ethers.Contract(contractAddress, contractABI, signer)
        setContract(contractInstance)
        localStorage.setItem('walletConnected', '1')
        console.log("Contract initialized successfully")
      } else {
        console.error("Critical: Contract deployment address or ABI not found.")
      }

    } catch (err) {
      console.error("MetaMask connection failed:", err)
      localStorage.removeItem('walletConnected')
    }
  }

  const disconnectWallet = () => {
    setAccount('')
    setWallet(null)
    setContract(null)
    setProvider(null)
    localStorage.removeItem('walletConnected')
  }

  // Auto-connect if already connected
  useEffect(() => {
    if (localStorage.getItem('walletConnected') === '1') {
      connectWallet()
    }

    if (window.ethereum) {
      window.ethereum.on('accountsChanged', (accs) => {
        if (accs.length > 0) {
          setAccount(accs[0])
          // Re-connect to update signer/contract with new account
          connectWallet();
        } else {
          disconnectWallet()
        }
      });

      // Reload page on network change to prevent ethers 'network changed' error
      window.ethereum.on('chainChanged', () => {
        window.location.reload();
      });
    }
  }, [])


  const copyAddress = async () => {
    const addr = ContractArtifact.address || CONTRACT_ADDRESS
    if (!addr) return
    try {
      await navigator.clipboard.writeText(addr)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (e) {
      console.warn('Clipboard copy failed', e)
    }
  }

  const getRouteFromLocation = () => {
    const hash = window.location.hash
    if (hash && hash.startsWith('#/')) return hash.slice(2)
    const p = window.location.pathname
    if (p && p !== '/') return p.replace(/^\//, '')
    return ''
  }

  useEffect(() => {
    const update = () => setRoute(getRouteFromLocation())
    update()
    window.addEventListener('hashchange', update)
    window.addEventListener('popstate', update)
    return () => {
      window.removeEventListener('hashchange', update)
      window.removeEventListener('popstate', update)
    }
  }, [])

  const renderRoute = () => {
    if (!route || route === '') {
      return (
        <>
          <LandingHero />
          <div className="bg-[#020617] px-6 pb-12">
            <div className="max-w-6xl mx-auto">
              <div className="inline-flex items-center gap-4 bg-white/5 border border-white/10 backdrop-blur-sm rounded-2xl px-6 py-4">
                <span className="text-[9px] font-black text-slate-500 uppercase tracking-[0.3em]">Contract Address</span>
                <span className="font-mono text-xs text-slate-300">{ContractArtifact.address || CONTRACT_ADDRESS || 'Not set'}</span>
                <button
                  onClick={copyAddress}
                  disabled={!(ContractArtifact.address || CONTRACT_ADDRESS)}
                  className="px-4 py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-[9px] font-black uppercase tracking-widest rounded-xl disabled:opacity-30 transition-all"
                >
                  {copied ? '✓ Copied' : 'Copy'}
                </button>
              </div>
            </div>
          </div>
        </>
      )

    }

    // Pass contract and wallet to children. 
    // IMPORTANT: wallet here is the Ethers Signer object.
    if (route === 'roles') return <Roles />

    // Package relevant auth info to sub-components
    const authProps = { contract, wallet, account };

    if (route === 'learner') return <LearnerDashboard {...authProps} />
    if (route === 'features') return <Features />
    if (route === 'how') return <HowItWorks />
    if (route === 'institution') return <InstitutionDashboard {...authProps} />
    if (route === 'coordinator') return <CoordinatorDashboard {...authProps} />
    if (route === 'handler') return <HandlerDashboard {...authProps} />
    if (route === 'register-institution') return <RegisterInstitution {...authProps} />
    if (route === 'nra') return <NRADashboard {...authProps} />
    if (route === 'bank') return <BankDashboard {...authProps} connect={connectWallet} />
    if (route === 'dai') return <DegreeAwardingDashboard {...authProps} />

    return (
      <main className="max-w-4xl mx-auto px-6 py-12">
        <h2 className="text-2xl font-bold mb-4">{route} Dashboard</h2>
        <p className="text-gray-600 mb-6">This page is not yet implemented.</p>
        <a href="#/roles" className="text-purple-600">Back to roles</a>
      </main>
    )
  }

  const dashboardRoutes = ['learner', 'institution', 'coordinator', 'handler', 'nra', 'register-institution', 'bank', 'dai'];
  const isDashboard = dashboardRoutes.includes(route);

  return (
    <div className="min-h-screen bg-[#020617]">
      {!isDashboard && (
        <Header
          account={account}
          connect={connectWallet}
          disconnect={disconnectWallet}
        />
      )}
      {isWrongNetwork && (
        <div className="bg-red-600 text-white p-3 text-center text-sm font-bold animate-pulse shadow-lg sticky top-0 z-[100]">
          ⚠️ WRONG NETWORK: Please switch MetaMask to "Ganache" (Chain ID: {ContractArtifact.chainId || 1337}) to use the Dashboard.
        </div>
      )}
      {renderRoute()}
    </div>
  )
}

export default App
