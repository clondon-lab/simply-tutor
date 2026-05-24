import { getDifficultyColor } from '../../utils/formatResponse';

export default function DifficultyBadge({ level }) {
  if (!level) return null;
  return (
    <span className={`inline-block text-xs font-semibold px-2.5 py-1 rounded-full uppercase tracking-wide ${getDifficultyColor(level)}`}>
      {level.charAt(0) + level.slice(1).toLowerCase()}
    </span>
  );
}
