import React, { useEffect, useRef } from 'react'

// Animated blockchain particle canvas
function BlockchainCanvas() {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')

    let width = canvas.width = canvas.offsetWidth
    let height = canvas.height = canvas.offsetHeight
    let animId

    const resize = () => {
      width = canvas.width = canvas.offsetWidth
      height = canvas.height = canvas.offsetHeight
    }
    window.addEventListener('resize', resize)

    // Nodes
    const NODE_COUNT = 70
    const nodes = Array.from({ length: NODE_COUNT }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.4,
      vy: (Math.random() - 0.5) * 0.4,
      r: Math.random() * 2.5 + 1,
      pulse: Math.random() * Math.PI * 2,
    }))

    const CONNECT_DIST = 160

    const draw = () => {
      ctx.clearRect(0, 0, width, height)

      // Move nodes
      nodes.forEach(n => {
        n.x += n.vx
        n.y += n.vy
        n.pulse += 0.02
        if (n.x < 0 || n.x > width) n.vx *= -1
        if (n.y < 0 || n.y > height) n.vy *= -1
      })

      // Draw connections
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const dx = nodes[i].x - nodes[j].x
          const dy = nodes[i].y - nodes[j].y
          const dist = Math.sqrt(dx * dx + dy * dy)
          if (dist < CONNECT_DIST) {
            const alpha = (1 - dist / CONNECT_DIST) * 0.35
            const grad = ctx.createLinearGradient(nodes[i].x, nodes[i].y, nodes[j].x, nodes[j].y)
            grad.addColorStop(0, `rgba(59,130,246,${alpha})`)
            grad.addColorStop(1, `rgba(99,102,241,${alpha})`)
            ctx.beginPath()
            ctx.strokeStyle = grad
            ctx.lineWidth = 0.8
            ctx.moveTo(nodes[i].x, nodes[i].y)
            ctx.lineTo(nodes[j].x, nodes[j].y)
            ctx.stroke()
          }
        }
      }

      // Draw nodes
      nodes.forEach(n => {
        const glow = Math.sin(n.pulse) * 0.5 + 0.5
        // Outer glow
        const grad = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r * 4)
        grad.addColorStop(0, `rgba(99,102,241,${0.4 * glow})`)
        grad.addColorStop(1, 'rgba(99,102,241,0)')
        ctx.beginPath()
        ctx.fillStyle = grad
        ctx.arc(n.x, n.y, n.r * 4, 0, Math.PI * 2)
        ctx.fill()

        // Core dot
        ctx.beginPath()
        ctx.fillStyle = `rgba(147,197,253,${0.6 + 0.4 * glow})`
        ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2)
        ctx.fill()
      })

      animId = requestAnimationFrame(draw)
    }

    draw()
    return () => {
      cancelAnimationFrame(animId)
      window.removeEventListener('resize', resize)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full"
      style={{ opacity: 0.7 }}
    />
  )
}

// Animated counter hook
function useCounter(target, duration = 2000) {
  const [count, setCount] = React.useState(0)
  const ref = useRef(null)

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        let start = 0
        const step = target / (duration / 16)
        const timer = setInterval(() => {
          start += step
          if (start >= target) { setCount(target); clearInterval(timer) }
          else setCount(Math.floor(start))
        }, 16)
        observer.disconnect()
      }
    }, { threshold: 0.1 })
    if (ref.current) observer.observe(ref.current)
    return () => observer.disconnect()
  }, [target, duration])

  return [count, ref]
}

// Single stat item
function StatItem({ value, suffix, label, color }) {
  const [count, ref] = useCounter(value)
  return (
    <div ref={ref} className="text-center group">
      <div className={`text-5xl font-black mb-2 bg-gradient-to-r ${color} bg-clip-text text-transparent`}>
        {count}{suffix}
      </div>
      <div className="text-slate-400 text-sm font-black uppercase tracking-[0.3em]">{label}</div>
    </div>
  )
}

export default function LandingHero() {
  return (
    <div className="w-full">
      {/* HERO SECTION */}
      <section className="relative min-h-screen flex flex-col items-center justify-center overflow-hidden bg-[#020617]">
        {/* Animated particle canvas */}
        <BlockchainCanvas />

        {/* Layered background glows */}
        <div className="absolute top-20 left-1/2 -translate-x-1/2 w-[900px] h-[500px] bg-blue-600/10 rounded-full blur-[140px] pointer-events-none" />
        <div className="absolute bottom-0 left-10 w-[400px] h-[400px] bg-indigo-700/10 rounded-full blur-[100px] pointer-events-none" />
        <div className="absolute top-10 right-10 w-[300px] h-[300px] bg-cyan-500/5 rounded-full blur-[80px] pointer-events-none" />

        {/* Hexagon grid overlay */}
        <div className="absolute inset-0 pointer-events-none" style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='80' height='92' viewBox='0 0 80 92'%3E%3Cpolygon fill='none' stroke='rgba(59,130,246,0.04)' stroke-width='1' points='40,2 76,22 76,70 40,90 4,70 4,22'/%3E%3C/svg%3E")`,
          backgroundSize: '80px 92px'
        }} />

        {/* Content */}
        <div className="relative z-10 text-center px-6 max-w-6xl mx-auto">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-blue-500/30 bg-blue-500/10 backdrop-blur-sm mb-10 animate-in fade-in slide-in-from-top-4 duration-700">
            <div className="w-1.5 h-1.5 bg-blue-400 rounded-full animate-pulse shadow-[0_0_8px_rgba(96,165,250,0.8)]"></div>
            <span className="text-[11px] font-black text-blue-300 uppercase tracking-[0.4em]">Powered by Blockchain Technology</span>
            <div className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-pulse shadow-[0_0_8px_rgba(129,140,248,0.8)]"></div>
          </div>

          {/* Main Heading */}
          <h1 className="text-6xl md:text-8xl font-black mb-8 leading-none tracking-tighter animate-in fade-in slide-in-from-bottom-8 duration-700">
            <span className="block text-white uppercase italic mb-2">Academic Bank</span>
            <span className="block bg-gradient-to-r from-blue-400 via-indigo-400 to-cyan-300 bg-clip-text text-transparent uppercase italic">of Credits</span>
          </h1>

          {/* Subtitle */}
          <p className="max-w-2xl mx-auto text-slate-400 text-lg leading-relaxed mb-12 animate-in fade-in slide-in-from-bottom-6 duration-1000 font-medium">
            A <span className="text-blue-400 font-black">decentralized</span> platform for managing academic credits, certificates, and degrees.{' '}
            <span className="text-indigo-300 font-black">Secure</span>, transparent, and accessible to all stakeholders.
          </p>

          {/* CTA Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-5 mb-20 animate-in fade-in slide-in-from-bottom-4 duration-1000">
            <a
              href="#/roles"
              className="group relative px-10 py-5 bg-blue-600 text-white font-black rounded-2xl uppercase tracking-[0.3em] text-[12px] transition-all hover:bg-blue-500 hover:scale-105 shadow-[0_0_40px_rgba(37,99,235,0.5)] hover:shadow-[0_0_60px_rgba(37,99,235,0.7)] overflow-hidden"
            >
              <span className="relative z-10 flex items-center gap-3">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                Select Your Role
              </span>
              <div className="absolute inset-0 bg-gradient-to-r from-blue-600 to-indigo-600 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
            </a>
            <a
              href="#/how"
              className="px-10 py-5 border border-white/10 bg-white/5 backdrop-blur-sm text-slate-300 font-black rounded-2xl uppercase tracking-[0.3em] text-[12px] hover:border-blue-500/40 hover:bg-blue-500/10 hover:text-white transition-all hover:scale-105"
            >
              Learn More
            </a>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-10 max-w-3xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-1200">
            {[
              { value: 10, suffix: '+', label: 'Institutions', color: 'from-blue-400 to-blue-300' },
              { value: 1000, suffix: '+', label: 'Learners', color: 'from-indigo-400 to-indigo-300' },
              { value: 5000, suffix: '+', label: 'Certificates', color: 'from-cyan-400 to-cyan-300' },
              { value: 100, suffix: '%', label: 'Secure', color: 'from-emerald-400 to-emerald-300' },
            ].map((s, i) => (
              <StatItem key={i} {...s} />
            ))}
          </div>
        </div>

        {/* Scroll indicator */}
        <div className="absolute bottom-10 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 animate-bounce">
          <span className="text-[9px] font-black text-slate-600 uppercase tracking-[0.5em]">Explore</span>
          <svg className="w-5 h-5 text-slate-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </section>

      {/* FEATURES SECTION */}
      <section className="relative bg-[#020617] py-28 px-6 overflow-hidden">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 left-1/2 w-full h-px bg-gradient-to-r from-transparent via-blue-500/30 to-transparent" />
        </div>

        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-20">
            <span className="text-[10px] font-black text-blue-400 uppercase tracking-[0.5em] mb-4 block opacity-60">Why Choose ABC</span>
            <h2 className="text-5xl font-black text-white uppercase italic tracking-tighter mb-4">Built for the<br /><span className="bg-gradient-to-r from-blue-400 to-indigo-400 bg-clip-text text-transparent">Future of Education</span></h2>
            <p className="text-slate-400 max-w-xl mx-auto font-medium">Every credential, certificate and credit — permanently recorded on an immutable blockchain ledger.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              {
                icon: (
                  <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
                ),
                title: 'Tamper-Proof Records',
                desc: 'Every certificate is stored on the blockchain — immutable, verifiable, and permanent. No more fraudulent credentials.',
                color: 'from-blue-500/20 to-blue-600/5',
                accent: 'text-blue-400 border-blue-500/20 bg-blue-500/10',
                glow: 'shadow-blue-500/20',
              },
              {
                icon: (
                  <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                ),
                title: 'Multi-Role Ecosystem',
                desc: 'Institutions, learners, coordinators, NRA, and degree-awarding bodies — all connected in a single ecosystem.',
                color: 'from-indigo-500/20 to-indigo-600/5',
                accent: 'text-indigo-400 border-indigo-500/20 bg-indigo-500/10',
                glow: 'shadow-indigo-500/20',
              },
              {
                icon: (
                  <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" /></svg>
                ),
                title: 'Instant Verification',
                desc: 'Any employer or institution can verify academic credentials instantly — no paperwork, no delays, fully transparent.',
                color: 'from-cyan-500/20 to-cyan-600/5',
                accent: 'text-cyan-400 border-cyan-500/20 bg-cyan-500/10',
                glow: 'shadow-cyan-500/20',
              },
            ].map((f, i) => (
              <div key={i} className={`relative group p-8 rounded-[2.5rem] border border-white/5 bg-gradient-to-b ${f.color} hover:border-white/10 hover:-translate-y-2 transition-all duration-500 cursor-default shadow-xl ${f.glow}`}>
                <div className={`w-16 h-16 rounded-2xl ${f.accent} border flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-500`}>
                  {f.icon}
                </div>
                <h3 className="text-xl font-black text-white uppercase italic tracking-tight mb-3">{f.title}</h3>
                <p className="text-slate-400 text-sm leading-relaxed font-medium">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS — visual pipeline */}
      <section className="relative bg-[#030A1A] py-28 px-6 overflow-hidden">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 left-1/2 w-full h-px bg-gradient-to-r from-transparent via-indigo-500/20 to-transparent" />
          <div className="absolute bottom-0 left-1/2 w-full h-px bg-gradient-to-r from-transparent via-blue-500/20 to-transparent" />
        </div>

        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-20">
            <span className="text-[10px] font-black text-indigo-400 uppercase tracking-[0.5em] mb-4 block opacity-60">How It Works</span>
            <h2 className="text-5xl font-black text-white uppercase italic tracking-tighter">Three Simple Steps<br /><span className="bg-gradient-to-r from-indigo-400 to-cyan-400 bg-clip-text text-transparent">To Verified Credentials</span></h2>
          </div>

          <div className="relative">
            {/* Connecting line */}
            <div className="hidden md:block absolute top-24 left-[16.6%] right-[16.6%] h-px bg-gradient-to-r from-blue-500/30 via-indigo-500/50 to-cyan-500/30" />

            <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
              {[
                { step: '01', title: 'Register & Verify', desc: 'Institutions apply and get approved by the National Registration Authority on-chain.', color: 'blue' },
                { step: '02', title: 'Issue & Upload', desc: 'Learners upload certificates. Coordinators verify and issue credits to the blockchain.', color: 'indigo' },
                { step: '03', title: 'Degree & Beyond', desc: 'Degree-awarding institutions issue final degrees. Banks verify for loans. All trustless.', color: 'cyan' },
              ].map((s, i) => (
                <div key={i} className="text-center group relative">
                  <div className={`w-20 h-20 mx-auto rounded-[2rem] flex items-center justify-center mb-6 relative
                    ${s.color === 'blue' ? 'bg-blue-500/10 border border-blue-500/30 shadow-[0_0_40px_rgba(59,130,246,0.2)]' :
                      s.color === 'indigo' ? 'bg-indigo-500/10 border border-indigo-500/30 shadow-[0_0_40px_rgba(99,102,241,0.2)]' :
                        'bg-cyan-500/10 border border-cyan-500/30 shadow-[0_0_40px_rgba(6,182,212,0.2)]'}
                    group-hover:scale-110 transition-transform duration-500`}>
                    <span className={`text-2xl font-black
                      ${s.color === 'blue' ? 'text-blue-400' : s.color === 'indigo' ? 'text-indigo-400' : 'text-cyan-400'}`}>
                      {s.step}
                    </span>
                    {/* Pulse ring */}
                    <div className={`absolute inset-0 rounded-[2rem] animate-ping opacity-10
                      ${s.color === 'blue' ? 'bg-blue-500' : s.color === 'indigo' ? 'bg-indigo-500' : 'bg-cyan-500'}`}
                      style={{ animationDuration: `${2 + i}s` }} />
                  </div>
                  <h3 className="text-lg font-black text-white uppercase italic tracking-tight mb-3">{s.title}</h3>
                  <p className="text-slate-400 text-sm leading-relaxed font-medium">{s.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* CTA SECTION */}
      <section className="relative bg-[#020617] py-28 px-6 overflow-hidden">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 left-1/2 w-full h-px bg-gradient-to-r from-transparent via-blue-500/20 to-transparent" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[300px] bg-blue-600/10 rounded-full blur-[100px]" />
        </div>

        <div className="max-w-3xl mx-auto text-center relative z-10">
          <span className="text-[10px] font-black text-blue-400 uppercase tracking-[0.5em] mb-6 block opacity-60">Get Started Today</span>
          <h2 className="text-6xl font-black text-white uppercase italic tracking-tighter mb-6">
            Ready to join the<br />
            <span className="bg-gradient-to-r from-blue-400 via-indigo-400 to-cyan-300 bg-clip-text text-transparent">Future?</span>
          </h2>
          <p className="text-slate-400 text-lg mb-12 font-medium">Select your role and start your journey on the Academic Bank of Credits platform.</p>
          <a
            href="#/roles"
            className="group inline-flex items-center gap-4 px-16 py-6 bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-black rounded-2xl uppercase tracking-[0.3em] text-[13px] hover:scale-105 transition-all shadow-[0_0_60px_rgba(37,99,235,0.5)] hover:shadow-[0_0_80px_rgba(37,99,235,0.7)]"
          >
            <svg className="w-5 h-5 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
            Enter the Platform
          </a>
        </div>
      </section>
    </div>
  )
}
