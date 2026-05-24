import DifficultyBadge from './DifficultyBadge';

function Section({ title, children, className = '' }) {
  if (!children) return null;
  return (
    <div className={`rounded-xl border border-gray-200 bg-white overflow-hidden ${className}`}>
      <div className="px-4 py-2.5 bg-gray-50 border-b border-gray-200">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-500">{title}</h3>
      </div>
      <div className="px-4 py-4 text-sm text-gray-800 leading-relaxed whitespace-pre-wrap">{children}</div>
    </div>
  );
}

function StepByStep({ text }) {
  if (!text) return null;
  const lines = text.split('\n').filter(Boolean);
  return (
    <div className="rounded-xl border border-gray-200 bg-white overflow-hidden">
      <div className="px-4 py-2.5 bg-gray-50 border-b border-gray-200">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-500">Step-by-Step Solution</h3>
      </div>
      <div className="divide-y divide-gray-100">
        {lines.map((line, i) => (
          <div key={i} className={`px-4 py-3 text-sm text-gray-800 leading-relaxed ${i % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'}`}>
            {line}
          </div>
        ))}
      </div>
    </div>
  );
}

export default function AnalysisResult({ parsedResponse, classNotesUsed }) {
  const { PROBLEM_IDENTIFIED, PROBLEM_TYPE, DIFFICULTY_LEVEL, CONCEPT_EXPLANATION,
    STEP_BY_STEP_SOLUTION, FINAL_ANSWER, GENERAL_STRATEGY, COMMON_MISTAKES } = parsedResponse;

  const noMath = PROBLEM_IDENTIFIED?.toLowerCase().includes('no math problem') ||
    PROBLEM_IDENTIFIED?.toLowerCase().includes('image unclear');

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="rounded-xl border border-gray-200 bg-white p-4 space-y-2">
        {PROBLEM_TYPE && (
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-medium text-gray-900">{PROBLEM_TYPE}</span>
            <DifficultyBadge level={DIFFICULTY_LEVEL} />
          </div>
        )}
        {PROBLEM_IDENTIFIED && (
          <p className="text-sm text-gray-600">{PROBLEM_IDENTIFIED}</p>
        )}
        {classNotesUsed && (
          <div className="mt-2 px-3 py-2 bg-green-50 rounded-lg text-xs font-medium text-green-700 flex items-center gap-1.5">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
            Solved using your class notes
          </div>
        )}
      </div>

      {noMath ? null : (
        <>
          <Section title="Concept Explanation">{CONCEPT_EXPLANATION}</Section>
          <StepByStep text={STEP_BY_STEP_SOLUTION} />
          {FINAL_ANSWER && (
            <div className="rounded-xl bg-green-50 border border-green-200 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-green-700 mb-1">Final Answer</p>
              <p className="text-base font-bold text-green-900">{FINAL_ANSWER}</p>
            </div>
          )}
          <Section title="General Strategy">{GENERAL_STRATEGY}</Section>
          <Section title="Common Mistakes">{COMMON_MISTAKES}</Section>
        </>
      )}
    </div>
  );
}
