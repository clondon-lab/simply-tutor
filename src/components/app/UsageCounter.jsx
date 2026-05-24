export default function UsageCounter({ remaining }) {
  const isEmpty = remaining === 0;
  return (
    <span className={`text-sm font-medium px-2.5 py-1 rounded-full ${isEmpty ? 'bg-red-100 text-red-700' : 'bg-indigo-50 text-indigo-700'}`}>
      {remaining} of 10 analyses remaining today
    </span>
  );
}
