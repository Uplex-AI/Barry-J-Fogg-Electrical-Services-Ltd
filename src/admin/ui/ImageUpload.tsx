import { useRef, useState, type DragEvent } from 'react';
import { ImagePlus } from 'lucide-react';
import { api } from '../../lib/api';

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED = ['image/jpeg', 'image/png', 'image/webp'];

interface ImageUploadProps {
  label: string;
  value: string;
  hint?: string;
  onChange?: (url: string) => void;
}

export function ImageUpload({ label, value, hint, onChange }: ImageUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [fileName, setFileName] = useState('');
  const [error, setError] = useState('');
  const [over, setOver] = useState(false);

  async function take(file: File | undefined) {
    if (!file) return;
    if (!ALLOWED.includes(file.type)) {
      setError('Please choose a JPG, PNG, or WebP photo.');
      setPreview(null);
      return;
    }
    if (file.size > MAX_BYTES) {
      setError('That photo is over 5 MB. Please choose a smaller one.');
      setPreview(null);
      return;
    }
    setError('');
    setFileName(file.name);
    const url = URL.createObjectURL(file);
    setPreview((current) => {
      if (current) URL.revokeObjectURL(current);
      return url;
    });
    if (!onChange) return;
    try {
      const uploaded = await api.uploadMedia(file);
      onChange(uploaded.url);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The photo could not be stored.');
    }
  }

  function onDrop(event: DragEvent) {
    event.preventDefault();
    setOver(false);
    take(event.dataTransfer.files?.[0]);
  }

  const shown = preview || (value && !value.startsWith('data:') ? value : '');

  return (
    <div>
      <p className="mb-1.5 text-sm font-medium text-[#172033]">{label}</p>
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        onDragOver={(event) => {
          event.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={onDrop}
        className={`flex w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-4 py-6 text-center transition ${
          over ? 'border-[#005EC4] bg-[#fff8e0]' : 'border-[#d5deec] bg-[#f8fafc] hover:border-[#1A2332] hover:bg-white'
        }`}
      >
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#e8f0ff] text-[#1A2332]">
          <ImagePlus className="h-5 w-5" />
        </span>
        <span className="text-sm font-semibold text-[#172033]">Drop a photo here, or click to choose</span>
        <span className="text-xs text-[#6d7b92]">JPG, PNG, or WebP. Maximum 5 MB.</span>
      </button>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        onChange={(event) => {
          take(event.target.files?.[0]);
          event.target.value = '';
        }}
      />
      {error ? <p className="mt-2 text-sm font-medium text-[#be123c]">{error}</p> : null}
      {preview ? (
        <p className="mt-2 text-xs leading-relaxed text-[#8a6200]">
          {fileName} is stored with the site and will be used when you save.
        </p>
      ) : hint ? (
        <p className="mt-2 text-xs leading-relaxed text-[#6d7b92]">{hint}</p>
      ) : null}
      {shown ? <img src={shown} alt="" className="mt-3 h-40 w-full rounded-2xl object-cover ring-1 ring-[#e6edf7]" /> : null}
    </div>
  );
}
