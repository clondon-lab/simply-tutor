import { useState } from 'react';

export default function ClassNotesInput({ classNotes, setClassNotes, practiceExample, setPracticeExample }) {
  const [open, setOpen] = useState(false);
  const hasContent = classNotes.trim() || practiceExample.trim();

  const toggleLabel = open
    ? '▲ Hide class notes'
    : hasContent
    ? '▼ Class notes added ✓'
    : '▼ Add your class notes (optional)';

  return (
    <div className="rounded-xl border border-gray-200 bg-white overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        className={`w-full px-4 py-3 text-left text-sm font-medium flex items-center gap-2 focus-ring
          ${hasContent ? 'text-green-700 bg-green-50' : 'text-indigo-600 bg-indigo-50 hover:bg-indigo-100'}`}
        aria-expanded={open}
      >
        <span>{toggleLabel}</span>
      </button>

      {open && (
        <div className="p-4 space-y-4 border-t border-gray-100">
          {/* Class Notes */}
          <div>
            <label htmlFor="classNotes" className="block text-sm font-medium text-gray-700 mb-1">
              Class Notes
            </label>
            <div className="relative">
              <textarea
                id="classNotes"
                value={classNotes}
                onChange={e => setClassNotes(e.target.value.slice(0, 500))}
                rows={4}
                maxLength={500}
                placeholder="Paste your teacher's notes or describe how your class solves this type of problem..."
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm resize-none focus-ring"
              />
              <span className="absolute bottom-2 right-3 text-xs text-gray-400">
                {classNotes.length} / 500
              </span>
            </div>
          </div>

          {/* Practice Example */}
          <div>
            <label htmlFor="practiceExample" className="block text-sm font-medium text-gray-700 mb-1">
              Practice Problem from Class
            </label>
            <div className="relative">
              <textarea
                id="practiceExample"
                value={practiceExample}
                onChange={e => setPracticeExample(e.target.value.slice(0, 1000))}
                rows={5}
                maxLength={1000}
                placeholder="Paste a worked example from your notes or textbook, including the steps shown..."
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm resize-none focus-ring"
              />
              <span className="absolute bottom-2 right-3 text-xs text-gray-400">
                {practiceExample.length} / 1000
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
