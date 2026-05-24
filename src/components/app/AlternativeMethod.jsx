import LoadingSpinner from './LoadingSpinner';

export default function AlternativeMethod({ alternatives, onGetAlternative, isLoading, altError }) {
  const maxReached = alternatives.length >= 2;

  return (
    <div className="space-y-4">
      {/* Render existing alternatives */}
      {alternatives.map((alt, i) => (
        <div key={i} className="rounded-xl bg-indigo-50 border border-indigo-200 border-l-4 border-l-indigo-600 p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-700 mb-2">
            Alternative Method {i + 1}
          </p>
          <div className="text-sm text-gray-800 leading-relaxed whitespace-pre-wrap">{alt}</div>
        </div>
      ))}

      {altError && (
        <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-4 py-3">{altError}</p>
      )}

      {isLoading && <LoadingSpinner />}

      {!isLoading && !maxReached && (
        <button
          onClick={onGetAlternative}
          className="w-full py-2.5 px-4 border-2 border-indigo-600 text-indigo-600 rounded-lg text-sm font-medium hover:bg-indigo-50 transition focus-ring"
        >
          Show me another way to solve this
        </button>
      )}
    </div>
  );
}
