import { useState, useEffect } from 'react'

export default function Header({ account, connect, disconnect }) {
  const [chainId, setChainId] = useState('')

  useEffect(() => {
    if (!window.ethereum) return

    // helper to get chainId only
    window.ethereum
      .request({ method: 'eth_chainId' })
      .then((id) => id && setChainId(id))
      .catch(() => { })

    const onChainChanged = (id) => setChainId(id)

    if (window.ethereum.on) {
      window.ethereum.on('chainChanged', onChainChanged)
    }

    return () => {
      if (window.ethereum && window.ethereum.removeListener) {
        window.ethereum.removeListener('chainChanged', onChainChanged)
      }
    }
  }, [])

  const getNetworkName = (id) => {
    if (!id) return ''
    try {
      const n = parseInt(id, 16)
      switch (n) {
        case 5777: return 'Ganache'
        case 1337: return 'Localhost'
        case 31337: return 'Hardhat'
        case 1: return 'Mainnet'
        case 5: return 'Goerli'
        default: return `Chain ${n}`
      }
    } catch (e) {
      return id
    }
  }

  const handleDisconnect = () => {
    if (confirm("Disconnect wallet?")) {
      disconnect();
    }
  }

  const handleConnect = () => {
    connect();
  }

  const short = account ? `${account.slice(0, 6)}...${account.slice(-4)}` : null
  const networkName = getNetworkName(chainId)
  const isGanache = networkName === 'Ganache' || networkName === 'Localhost' || networkName === 'Hardhat'

  return (
    <header className="flex items-center justify-between py-6 px-8">
      <div className="flex items-center gap-3 cursor-pointer" onClick={() => window.location.hash = ''}>
        <div className="w-10 h-10 bg-purple-600 text-white rounded flex items-center justify-center font-bold">ABC</div>
        <div className="font-semibold text-lg">ABC DApp</div>
      </div>

      <nav className="hidden md:flex gap-6 text-gray-600">
        <a href="#/features" className="hover:text-gray-900">Features</a>
        <a href="#/how" className="hover:text-gray-900">How it Works</a>
      </nav>

      <div className="flex items-center gap-3">
        {networkName && (
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <span className={`w-2 h-2 rounded-full ${isGanache ? 'bg-green-500' : 'bg-yellow-400'}`}></span>
            <span>{networkName}</span>
          </div>
        )}

        {short && (
          <div className="px-3 py-1 border rounded-full bg-white/60 text-sm">{short}</div>
        )}

        {account ? (
          <div className="flex items-center gap-2">
            <button
              onClick={handleDisconnect}
              className="px-4 py-2 rounded bg-white border text-sm hover:bg-gray-50"
            >
              Logout
            </button>
          </div>
        ) : (
          <button
            onClick={handleConnect}
            className="px-4 py-2 rounded bg-white border text-sm hover:bg-gray-50"
          >
            Connect
          </button>
        )}
      </div>
    </header>
  )
}
