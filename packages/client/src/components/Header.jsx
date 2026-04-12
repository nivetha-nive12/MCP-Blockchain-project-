import { useState, useEffect } from 'react'

export default function Header({ account, connect, disconnect }) {
  const [chainId, setChainId] = useState('')
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    if (!window.ethereum) return
    window.ethereum
      .request({ method: 'eth_chainId' })
      .then((id) => id && setChainId(id))
      .catch(() => { })

    const onChainChanged = (id) => setChainId(id)
    if (window.ethereum.on) window.ethereum.on('chainChanged', onChainChanged)
    return () => {
      if (window.ethereum?.removeListener) window.ethereum.removeListener('chainChanged', onChainChanged)
    }
  }, [])

  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 20)
    window.addEventListener('scroll', handler)
    return () => window.removeEventListener('scroll', handler)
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
    } catch (e) { return id }
  }

  const short = account ? `${account.slice(0, 6)}...${account.slice(-4)}` : null
  const networkName = getNetworkName(chainId)
  const isLocal = ['Ganache', 'Localhost', 'Hardhat'].includes(networkName)

  return (
    <header className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${scrolled ? 'bg-[#020617]/95 backdrop-blur-xl border-b border-white/5 shadow-2xl' : 'bg-transparent'}`}>
      <div className="max-w-7xl mx-auto px-8 h-20 flex items-center justify-between">

        {/* Logo */}
        <div
          className="flex items-center gap-4 cursor-pointer group"
          onClick={() => window.location.hash = ''}
        >
          <div className="relative w-12 h-12 bg-blue-600/10 border border-blue-500/30 rounded-2xl flex items-center justify-center group-hover:bg-blue-600 group-hover:border-blue-500 transition-all duration-500 shadow-[0_0_20px_rgba(37,99,235,0.3)]">
            <span className="text-[10px] font-black text-blue-400 group-hover:text-white tracking-widest transition-colors">ABC</span>
          </div>
          <div>
            <div className="font-black text-white text-lg uppercase italic tracking-tight leading-none group-hover:text-blue-400 transition-colors">ABC DApp</div>
            <div className="text-[8px] font-black text-slate-600 uppercase tracking-[0.4em]">Blockchain Platform</div>
          </div>
        </div>

        {/* Nav links */}
        <nav className="hidden md:flex items-center gap-1">
          {[
            { label: 'Features', href: '#/features' },
            { label: 'How It Works', href: '#/how' },
            { label: 'Roles', href: '#/roles' },
          ].map(link => (
            <a
              key={link.label}
              href={link.href}
              className="px-5 py-2.5 text-slate-400 hover:text-white font-black text-[10px] uppercase tracking-[0.3em] rounded-xl hover:bg-white/5 transition-all duration-300"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Right side */}
        <div className="flex items-center gap-4">
          {/* Network badge */}
          {networkName && (
            <div className="hidden md:flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 border border-white/5">
              <div className={`w-1.5 h-1.5 rounded-full animate-pulse ${isLocal ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.6)]' : 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.6)]'}`} />
              <span className={`text-[9px] font-black uppercase tracking-widest ${isLocal ? 'text-emerald-400' : 'text-amber-400'}`}>{networkName}</span>
            </div>
          )}

          {/* Wallet address pill */}
          {short && (
            <div className="hidden md:flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-500/10 border border-blue-500/20">
              <div className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse" />
              <span className="text-[9px] font-mono font-black text-blue-400 tracking-widest">{short}</span>
            </div>
          )}

          {/* Connect / Logout button */}
          {account ? (
            <button
              onClick={() => window.confirm('Disconnect wallet?') && disconnect()}
              className="flex items-center gap-2 px-5 py-2.5 bg-white/5 border border-white/10 text-slate-400 hover:text-rose-400 hover:border-rose-500/30 hover:bg-rose-500/10 font-black text-[10px] uppercase tracking-widest rounded-xl transition-all duration-300"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>
              Logout
            </button>
          ) : (
            <button
              onClick={connect}
              className="flex items-center gap-2 px-6 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-black text-[10px] uppercase tracking-widest rounded-xl transition-all duration-300 shadow-[0_0_20px_rgba(37,99,235,0.4)] hover:shadow-[0_0_30px_rgba(37,99,235,0.6)] hover:scale-105"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" /></svg>
              Connect Wallet
            </button>
          )}

          {/* Mobile menu toggle */}
          <button
            className="md:hidden p-2.5 text-slate-500 hover:text-white bg-white/5 border border-white/5 rounded-xl transition-all"
            onClick={() => setMenuOpen(!menuOpen)}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              {menuOpen
                ? <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                : <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />}
            </svg>
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {menuOpen && (
        <div className="md:hidden bg-[#0A0F1E]/95 backdrop-blur-xl border-t border-white/5 px-8 py-6 flex flex-col gap-4 animate-in slide-in-from-top-2 duration-300">
          {[
            { label: 'Features', href: '#/features' },
            { label: 'How It Works', href: '#/how' },
            { label: 'Roles', href: '#/roles' },
          ].map(link => (
            <a
              key={link.label}
              href={link.href}
              onClick={() => setMenuOpen(false)}
              className="text-slate-400 hover:text-white font-black text-[11px] uppercase tracking-[0.3em] py-2 border-b border-white/5 transition-colors"
            >
              {link.label}
            </a>
          ))}
          {networkName && (
            <div className="flex items-center gap-2 pt-2">
              <div className={`w-1.5 h-1.5 rounded-full ${isLocal ? 'bg-emerald-400' : 'bg-amber-400'}`} />
              <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest">{networkName}</span>
            </div>
          )}
        </div>
      )}
    </header>
  )
}
