import SessionHistory from '../app/SessionHistory';

export default function Sidebar({ sessions, activeSessionId, onSelectSession, mobileOpen, onClose }) {
  return (
    <>
      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/30 z-30 lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      {/* Sidebar panel */}
      <aside
        className={`fixed top-0 left-0 h-full w-72 bg-white border-r border-gray-200 z-40 flex flex-col
          transition-transform duration-200 ease-in-out
          ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}
          lg:static lg:translate-x-0 lg:flex`}
      >
        <div className="h-14 px-4 flex items-center justify-between border-b border-gray-200 flex-shrink-0">
          <h2 className="text-sm font-semibold text-gray-700">Session History</h2>
          <button
            onClick={onClose}
            className="lg:hidden p-1 rounded text-gray-400 hover:text-gray-600 focus-ring"
            aria-label="Close sidebar"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">
          <SessionHistory
            sessions={sessions}
            activeSessionId={activeSessionId}
            onSelectSession={id => { onSelectSession(id); onClose(); }}
          />
        </div>

        <div className="px-4 py-3 border-t border-gray-100">
          <p className="text-xs text-gray-400 text-center">History clears when you refresh</p>
        </div>
      </aside>
    </>
  );
}
