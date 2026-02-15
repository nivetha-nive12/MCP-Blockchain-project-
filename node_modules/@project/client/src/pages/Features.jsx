import React from 'react'

export default function Features() {
  const goHome = () => { window.location.hash = '#/' }

  return (
    <main className="max-w-4xl mx-auto px-6 py-12">
      <div className="flex items-center justify-between mb-6">
        <button onClick={goHome} className="px-3 py-1 rounded bg-white border text-sm hover:bg-gray-50">← Back</button>
        <h2 className="text-3xl font-extrabold text-center flex-1">Features</h2>
        <div style={{width:72}} />
      </div>

      <div className="bg-white rounded shadow p-6">
        <h3 className="text-xl font-bold mb-3">Key Features</h3>
        <ul className="list-disc pl-5 text-gray-700">
          <li>Decentralized certificate issuance & verification</li>
          <li>Academic credit tracking across institutions</li>
          <li>Role-based dashboards for learners, institutions, coordinators</li>
          <li>Secure, auditable diploma issuance</li>
        </ul>
      </div>
    </main>
  )
}
