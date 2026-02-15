import React from 'react'

export default function HowItWorks() {
  const goHome = () => { window.location.hash = '#/' }

  return (
    <main className="max-w-4xl mx-auto px-6 py-12">
      <div className="flex items-center justify-between mb-6">
        <button onClick={goHome} className="px-3 py-1 rounded bg-white border text-sm hover:bg-gray-50">← Back</button>
        <h2 className="text-3xl font-extrabold text-center flex-1">How it Works</h2>
        <div style={{width:72}} />
      </div>

      <div className="bg-white rounded shadow p-6">
        <h3 className="text-xl font-bold mb-3">Overview</h3>
        <p className="text-gray-700">This dApp connects institutions, learners, coordinators and banks on a blockchain-backed academic credits ledger. Institutions issue certificates, learners upload proofs, coordinators validate credit transfers, and the degree authority issues diplomas when criteria are met.</p>
        <ol className="list-decimal pl-5 mt-4 text-gray-700">
          <li>Register institution and learners.</li>
          <li>Issue and map course credits.</li>
          <li>Submit certificates for verification.</li>
          <li>Coordinator reviews and accepts credits.</li>
          <li>Degree authority issues diploma when eligible.</li>
        </ol>
      </div>
    </main>
  )
}
