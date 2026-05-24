const SECTIONS = [
  'PROBLEM_IDENTIFIED',
  'PROBLEM_TYPE',
  'DIFFICULTY_LEVEL',
  'CONCEPT_EXPLANATION',
  'STEP_BY_STEP_SOLUTION',
  'FINAL_ANSWER',
  'GENERAL_STRATEGY',
  'COMMON_MISTAKES',
];

export function parseAIResponse(rawText) {
  const result = {};
  SECTIONS.forEach((section, i) => {
    const start = rawText.indexOf(`${section}:`);
    const end = i < SECTIONS.length - 1
      ? rawText.indexOf(`${SECTIONS[i + 1]}:`)
      : rawText.length;
    if (start !== -1) {
      result[section] = rawText.slice(start + section.length + 1, end).trim();
    }
  });
  return result;
}

export function getDifficultyColor(level) {
  return {
    FOUNDATIONAL: 'bg-green-100 text-green-800',
    INTERMEDIATE: 'bg-yellow-100 text-yellow-800',
    ADVANCED: 'bg-purple-100 text-purple-800',
  }[level] ?? 'bg-gray-100 text-gray-800';
}
