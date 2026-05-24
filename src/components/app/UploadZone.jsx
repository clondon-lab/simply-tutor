import { useRef, useState } from 'react';

export default function UploadZone({ onFileSelected, limitReached }) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);

  function handleFiles(files) {
    if (files && files[0]) onFileSelected(files[0]);
  }

  function onDrop(e) {
    e.preventDefault();
    setDragging(false);
    handleFiles(e.dataTransfer.files);
  }

  if (limitReached) {
    return (
      <div className="rounded-2xl bg-amber-50 border border-amber-200 p-8 text-center">
        <div className="text-3xl mb-3">📚</div>
        <p className="font-semibold text-gray-900 mb-1">You've used all 10 analyses for today.</p>
        <p className="text-sm text-gray-600">Your limit resets at midnight. Keep your notes handy for tomorrow!</p>
      </div>
    );
  }

  return (
    <div
      className={`rounded-2xl border-2 border-dashed p-10 text-center cursor-pointer transition
        ${dragging ? 'border-indigo-500 bg-indigo-50' : 'border-gray-300 bg-white hover:border-indigo-400 hover:bg-gray-50'}`}
      onDragOver={e => { e.preventDefault(); setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={onDrop}
      onClick={() => inputRef.current?.click()}
      role="button"
      tabIndex={0}
      aria-label="Upload a photo of your math problem"
      onKeyDown={e => e.key === 'Enter' && inputRef.current?.click()}
    >
      <div className="flex flex-col items-center gap-3">
        <div className="w-14 h-14 rounded-full bg-indigo-100 flex items-center justify-center">
          <svg className="w-7 h-7 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
        </div>
        <div>
          <p className="font-semibold text-gray-900">Upload a photo of your math problem</p>
          <p className="text-sm text-gray-500 mt-1">Drag &amp; drop or click to browse</p>
          <p className="text-xs text-gray-400 mt-1">Supports JPG, PNG, HEIC, WebP · Max 10MB</p>
        </div>
      </div>

      {/* Hidden file input — capture="environment" for mobile camera */}
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
        capture="environment"
        className="hidden"
        onChange={e => handleFiles(e.target.files)}
      />
    </div>
  );
}
