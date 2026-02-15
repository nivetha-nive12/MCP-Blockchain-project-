import React from 'react'

export default function LandingHero() {
  return (
    <main className="bg-gradient-to-r from-white via-gray-50 to-purple-50">
      <section className="max-w-6xl mx-auto py-20 px-6 text-center">
        <div className="inline-flex items-center px-3 py-1 rounded-full bg-purple-100 text-purple-600 mb-6 text-sm">
          Powered by Blockchain Technology
        </div>

        <h1 className="text-5xl md:text-6xl font-extrabold leading-tight mb-6">
          Academic Bank of <span className="text-purple-600">Credits</span>
        </h1>

        <p className="max-w-2xl mx-auto text-gray-600 mb-8">
          A decentralized platform for managing academic credits, certificates, and degrees. Secure, transparent, and accessible to all stakeholders.
        </p>

        <div className="flex justify-center gap-4">
          <a href="#/roles" className="bg-purple-600 text-white px-6 py-3 rounded shadow hover:opacity-95">Select Your Role</a>
          <a href="#/how" className="border px-6 py-3 rounded hover:bg-gray-50">Learn More</a>
        </div>

        <div className="mt-16">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            <div className="text-center">
              <div className="text-4xl font-bold text-purple-600">10+</div>
              <div className="text-sm text-gray-600">Institutions</div>
            </div>

            <div className="text-center">
              <div className="text-4xl font-bold text-purple-600">1000+</div>
              <div className="text-sm text-gray-600">Learners</div>
            </div>

            <div className="text-center">
              <div className="text-4xl font-bold text-purple-600">5000+</div>
              <div className="text-sm text-gray-600">Certificates</div>
            </div>

            <div className="text-center">
              <div className="text-4xl font-bold text-purple-600">100%</div>
              <div className="text-sm text-gray-600">Secure</div>
            </div>
          </div>
        </div>
      </section>
    </main>
  )
}
