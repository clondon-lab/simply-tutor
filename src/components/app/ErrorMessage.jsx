export default function ErrorMessage({ message, onRetry }) {
  return (
    <div className="rounded-xl bg-red-50 border border-red-200 p-5 flex flex-col gap-3" role="alert">
      <div className="flex items-start gap-3">
        <svg className="w-5 h-5 text-red-500 mt-0.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.072 16.5c-.77.833.192 2.5 1.732 2.5z" />
        </svg>
        <p className="text-sm text-red-700">{message}</p>
      </div>
      {onRetry && (
        <button
          onClick={onRetry}
          className="self-start text-sm font-medium text-red-700 underline hover:no-underline focus-ring rounded"
        >
          Try again
        </button>
      )}
    </div>
  );
}
