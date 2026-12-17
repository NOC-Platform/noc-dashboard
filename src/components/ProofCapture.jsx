import { useRef, useState } from 'react';
import imageCompression from 'browser-image-compression';
import { Camera, X, Loader2 } from 'lucide-react';

const MAX_MB = 3;

export default function ProofCapture({ photos = [], onChange, disabled, max = 3 }) {
  const inputRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleFiles = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    const remaining = max - photos.length;
    const toProcess = files.slice(0, remaining);
    if (files.length > remaining) {
      setError(`Only ${remaining} more photo${remaining === 1 ? '' : 's'} can be added.`);
    } else {
      setError('');
    }

    setBusy(true);
    try {
      const compressed = [];
      for (const file of toProcess) {
        if (!file.type.startsWith('image/')) continue;
        const out = await imageCompression(file, {
          maxSizeMB: MAX_MB,
          maxWidthOrHeight: 1920,
          useWebWorker: true,
          fileType: 'image/jpeg',
        });
        const dataUrl = await imageCompression.getDataUrlFromFile(out);
        compressed.push({
          id: `${Date.now()}_${Math.random().toString(36).slice(2)}`,
          name: file.name,
          dataUrl,
          size: out.size,
        });
      }
      onChange([...photos, ...compressed]);
    } catch (err) {
      console.error(err);
      setError('Could not process photo. Try again.');
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const remove = (id) => onChange(photos.filter((p) => p.id !== id));

  return (
    <div>
      <div className="grid grid-cols-3 gap-2">
        {photos.map((p) => (
          <div key={p.id} className="relative aspect-square overflow-hidden rounded-lg border-2 border-gray-200 dark:border-gray-600">
            <img src={p.dataUrl} alt={p.name} className="h-full w-full object-cover" />
            {!disabled && (
              <button
                type="button"
                onClick={() => remove(p.id)}
                className="absolute right-1 top-1 rounded-full bg-red-600 p-1 text-white shadow"
                aria-label="Remove photo"
              >
                <X size={12} />
              </button>
            )}
          </div>
        ))}

        {!disabled && photos.length < max && (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="flex aspect-square flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-gray-300 text-gray-500 hover:border-blue-500 hover:bg-blue-50 hover:text-blue-500 dark:border-gray-600 dark:hover:bg-blue-900/10"
          >
            {busy ? <Loader2 size={18} className="animate-spin" /> : <Camera size={18} />}
            <span className="text-[10px] font-medium">{busy ? 'Processing' : 'Take Photo'}</span>
          </button>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        capture="environment"
        multiple
        onChange={handleFiles}
        className="hidden"
      />

      {error && <p className="mt-2 text-xs text-red-500">{error}</p>}
      <p className="mt-2 text-[10px] text-gray-400">
        Photos are compressed to ≤ {MAX_MB} MB each. Up to {max} per job.
      </p>
    </div>
  );
}