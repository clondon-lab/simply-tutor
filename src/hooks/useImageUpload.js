const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'];
const MAX_BYTES = 10 * 1024 * 1024; // 10MB

export function useImageUpload() {
  function validateFile(file) {
    if (!file) return 'Please upload a photo first.';
    if (!ACCEPTED_TYPES.includes(file.type.toLowerCase())) {
      return 'Please upload a JPG, PNG, HEIC, or WebP image.';
    }
    if (file.size > MAX_BYTES) {
      return 'That photo is too large. Please use an image under 10MB.';
    }
    return null;
  }

  function toBase64(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result.split(',')[1]);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  function getMediaType(file) {
    if (file.type === 'image/heic' || file.type === 'image/heif') return 'image/jpeg';
    return file.type || 'image/jpeg';
  }

  return { validateFile, toBase64, getMediaType };
}
