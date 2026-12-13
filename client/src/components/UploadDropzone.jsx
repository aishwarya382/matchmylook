import { useRef, useState } from 'react';
import { UploadCloud, X, Image as ImageIcon } from 'lucide-react';
import toast from 'react-hot-toast';

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export default function UploadDropzone({ file, previewUrl, onFileSelect, onClear, disabled }) {
  const inputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);

  const isAllowedFile = (candidate) => {
    if (ALLOWED_TYPES.includes(candidate.type)) return true;
    const ext = candidate.name?.split('.').pop()?.toLowerCase();
    return ['jpg', 'jpeg', 'png', 'webp'].includes(ext);
  };

  const validateAndSet = (candidate) => {
    if (!candidate) return;

    if (!isAllowedFile(candidate)) {
      toast.error('Please choose a JPG, PNG, or WEBP image.');
      return;
    }

    if (candidate.size > MAX_BYTES) {
      toast.error('Image must be 5MB or smaller.');
      return;
    }

    onFileSelect(candidate);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (disabled) return;
    const dropped = e.dataTransfer?.files?.[0];
    validateAndSet(dropped);
  };

  const handleDragEnter = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!disabled) setIsDragging(true);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.dataTransfer) {
      e.dataTransfer.dropEffect = disabled ? 'none' : 'copy';
    }
    if (!disabled) setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const formatFileSize = (bytes) => {
    if (!bytes) return '';
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  if (previewUrl && file) {
    return (
      <div className="glass-panel relative overflow-hidden rounded-3xl p-3">
        <div className="relative aspect-[3/4] max-h-[440px] w-full overflow-hidden rounded-2xl bg-stone-100">
          <img
            src={previewUrl}
            alt="Uploaded dress preview"
            className="h-full w-full object-cover"
          />
          {!disabled && (
            <button
              type="button"
              onClick={onClear}
              aria-label="Remove selected photo"
              className="absolute right-3 top-3 inline-flex h-9 w-9 items-center justify-center rounded-full bg-stone-900/80 text-white backdrop-blur-sm transition hover:bg-stone-900"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        <div className="mt-3 flex items-center justify-between px-1 text-xs text-stone-500">
          <span className="flex items-center gap-1.5 truncate font-medium text-stone-700">
            <ImageIcon className="h-3.5 w-3.5 shrink-0 text-terracotta" />
            <span className="truncate">{file.name}</span>
          </span>
          <span className="shrink-0 pl-2">{formatFileSize(file.size)}</span>
        </div>
      </div>
    );
  }

  return (
    <div
      onDrop={handleDrop}
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onClick={() => !disabled && inputRef.current?.click()}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if ((e.key === 'Enter' || e.key === ' ') && !disabled) {
          e.preventDefault();
          inputRef.current?.click();
        }
      }}
      className={`glass-panel group flex min-h-[340px] cursor-pointer flex-col items-center justify-center rounded-3xl border-2 border-dashed p-8 text-center transition-all ${
        isDragging
          ? 'border-terracotta bg-amber-50/60 scale-[1.01]'
          : 'border-stone-300/90 hover:border-stone-900'
      }`}
    >
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        disabled={disabled}
        onChange={(e) => {
          validateAndSet(e.target.files?.[0]);
          e.target.value = '';
        }}
      />

      <div className="pointer-events-none mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-sand text-stone-800 transition-transform group-hover:scale-105">
        <UploadCloud className="h-7 w-7" />
      </div>

      <h3 className="pointer-events-none font-editorial text-2xl font-semibold text-stone-900">
        Drop dress photo
      </h3>
      <p className="pointer-events-none mt-1.5 text-sm text-stone-500">
        Drag & drop or{' '}
        <span className="font-medium text-terracotta underline underline-offset-2">
          browse
        </span>
      </p>
      <p className="pointer-events-none mt-4 rounded-full bg-stone-100/80 px-3 py-1 text-xs font-medium text-stone-500">
        JPG, PNG, WEBP • Max 5MB
      </p>
    </div>
  );
}
