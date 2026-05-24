import DifficultyBadge from './DifficultyBadge';

function formatTime(ts) {
  return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export default function SessionHistory({ sessions, activeSessionId, onSelectSession }) {
  if (sessions.length === 0) {
    return (
      <div className="p-4 text-center text-sm text-gray-400">
        <p>No history yet.</p>
        <p className="mt-1 text-xs">Solved problems appear here.</p>
      </div>
    );
  }

  return (
    <div className="divide-y divide-gray-100">
      {sessions.map(s => {
        const isActive = s.id === activeSessionId;
        const problem = s.parsedResponse?.PROBLEM_IDENTIFIED ?? 'Math problem';
        const level = s.parsedResponse?.DIFFICULTY_LEVEL;
        return (
          <button
            key={s.id}
            onClick={() => onSelectSession(s.id)}
            className={`w-full text-left px-4 py-3 transition hover:bg-gray-50 focus-ring
              ${isActive ? 'bg-indigo-50 border-l-2 border-indigo-600' : ''}`}
          >
            <div className="flex items-start justify-between gap-2">
              <p className="text-sm text-gray-800 line-clamp-2 flex-1">{problem}</p>
              {level && <DifficultyBadge level={level} />}
            </div>
            <div className="mt-1 flex items-center gap-2">
              <span className="text-xs text-gray-400">{formatTime(s.timestamp)}</span>
              {s.classNotes && (
                <span className="text-xs text-green-600">Notes attached</span>
              )}
            </div>
            {s.imagePreviewUrl && (
              <img
                src={s.imagePreviewUrl}
                alt=""
                className="mt-2 w-full h-20 object-cover rounded-lg bg-gray-100"
              />
            )}
          </button>
        );
      })}
    </div>
  );
}
