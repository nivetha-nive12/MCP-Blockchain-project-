import React from 'react'

const RoleCard = ({ title, subtitle, onClick, icon }) => (
  <div onClick={onClick} className="cursor-pointer p-6 rounded-2xl bg-white shadow hover:shadow-lg transition-transform transform hover:-translate-y-1">
    <div className="flex items-center gap-4 mb-4">
      <div className="w-12 h-12 bg-purple-50 text-purple-600 rounded flex items-center justify-center font-bold">{icon || 'R'}</div>
      <div>
        <h3 className="text-lg font-bold">{title}</h3>
        <p className="text-sm text-gray-500">{subtitle}</p>
      </div>
    </div>
    <div className="text-sm text-purple-600 font-medium">Enter Dashboard →</div>
  </div>
)

export default function Roles() {
  const go = (path) => () => { window.location.hash = `#/${path}` }
  const goHome = () => { window.location.hash = '#/' }

  return (
    <main className="max-w-6xl mx-auto px-6 py-12">
      <div className="flex items-center justify-between mb-6">
        <button onClick={goHome} className="px-3 py-1 rounded bg-white border text-sm hover:bg-gray-50">← Back</button>
        <h2 className="text-3xl font-extrabold text-center flex-1">Select Your Role</h2>
        <div style={{ width: 72 }} />
      </div>
      <p className="text-center text-gray-600 mb-8">Choose your role to access the appropriate dashboard.</p>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <RoleCard title="NRA Admin" subtitle="Approve institutions, manage registration authority" onClick={go('nra')} icon={'🛡️'} />
        <RoleCard title="Learner" subtitle="Upload certificates, track credits, apply for diploma" onClick={go('learner')} icon={'🎓'} />
        <RoleCard title="Institution" subtitle="Register learners, issue and verify certificates" onClick={go('institution')} icon={'🏫'} />
        <RoleCard title="Coordinator" subtitle="Review and verify submitted certificates" onClick={go('coordinator')} icon={'✅'} />
        <RoleCard title="Course Handler" subtitle="Define courses, map credits, validate completions" onClick={go('handler')} icon={'📘'} />
        <RoleCard title="ABC Bank" subtitle="Central credit repository, track eligibility" onClick={go('bank')} icon={'🏦'} />
        <RoleCard title="Degree Awarding Auth" subtitle="Issue diplomas to eligible learners" onClick={go('dai')} icon={'🎖️'} />
      </div>
    </main>
  )
}
