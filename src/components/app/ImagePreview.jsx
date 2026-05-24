export default function ImagePreview({ imageUrl, altText, onChangePhoto }) {
  return (
    <div className="rounded-xl overflow-hidden border border-gray-200 bg-white">
      <img
        src={imageUrl}
        alt={altText || 'Uploaded math problem'}
        className="w-full max-h-72 object-contain bg-gray-50"
      />
      <div className="px-4 py-2 border-t border-gray-100 flex justify-end">
        <button
          onClick={onChangePhoto}
          className="text-sm text-indigo-600 hover:text-indigo-700 focus-ring rounded"
        >
          Choose a different photo
        </button>
      </div>
    </div>
  );
}
