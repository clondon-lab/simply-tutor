import UsageCounter from '../app/UsageCounter';

export default function NavBar({ analysesRemaining, user, onLogout, onNewProblem, onToggleSidebar }) {
  const initials = user?.user_metadata?.full_name
    ? user.user_metadata.full_name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()
    : user?.email?.[0]?.toUpperCase() ?? '?';

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 h-14 flex items-center justify-between gap-4">
        {/* Left: hamburger (mobile) + logo */}
        <div className="flex items-center gap-3">
          <button
            onClick={onToggleSidebar}
            className="lg:hidden p-1.5 rounded-lg text-gray-500 hover:bg-gray-100 focus-ring"
            aria-label="Toggle history sidebar"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 bg-indigo-600 rounded-lg flex items-center justify-center">
              <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 11h.01M12 11h.01M15 11h.01M4 19h16a2 2 0 002-2V7a2 2 0 00-2-2H4a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
            </div>
            <span className="font-bold text-gray-900 hidden sm:block">Simply Tutor</span>
          </div>
        </div>

        {/* Center: usage counter */}
        <div className="hidden sm:block">
          <UsageCounter remaining={analysesRemaining} />
        </div>

        {/* Right: new problem + user menu */}
        <div className="flex items-center gap-3">
          <button
            onClick={onNewProblem}
            className="text-sm font-medium text-indigo-600 hover:text-indigo-700 focus-ring rounded hidden sm:block"
          >
            Try another problem
          </button>
          <div className="relative group">
            <button
              className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-700 text-xs font-bold flex items-center justify-center focus-ring"
              aria-label="User menu"
            >
              {initials}
            </button>
            <div className="absolute right-0 mt-1 w-48 bg-white rounded-xl shadow-lg border border-gray-200 py-1 hidden group-focus-within:block group-hover:block z-50">
              <div className="px-4 py-2 border-b border-gray-100">
                <p className="text-xs text-gray-500 truncate">{user?.email}</p>
              </div>
              <div className="px-3 py-2 sm:hidden">
                <UsageCounter remaining={analysesRemaining} />
              </div>
              <button
                onClick={onLogout}
                className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 focus-ring"
              >
                Log Out
              </button>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
