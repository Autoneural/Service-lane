import React, { useEffect, useRef, useState } from 'react';
import { UploadCloud, X, Film, Plus, AlertCircle } from 'lucide-react';
import { UploadedMediaFile } from '../types';
import { formatFileSize, validateMediaUpload } from '../utils/marketplace';

interface ImageUploaderProps {
  files: UploadedMediaFile[];
  onChange: (files: UploadedMediaFile[]) => void;
  heading?: string;
  description?: string;
  helperMessage?: string;
  allowVideo?: boolean;
  maxFiles?: number;
}

export const ImageUploader: React.FC<ImageUploaderProps> = ({
  files,
  onChange,
  heading = 'Show Us Your Property',
  description = 'Upload photos of your home so our team can better understand the cleaning requirements.',
  helperMessage = 'Clear photographs help us prepare a more accurate quotation.',
  allowVideo = true,
  maxFiles = 12,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const filesRef = useRef(files);
  filesRef.current = files;
  const [isDragging, setIsDragging] = useState(false);
  const [uploadErrors, setUploadErrors] = useState<string[]>([]);

  useEffect(() => {
    return () => {
      for (const f of filesRef.current) {
        if (f.previewUrl.startsWith('blob:')) URL.revokeObjectURL(f.previewUrl);
      }
    };
  }, []);

  const processFileList = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const errors: string[] = [];
    const incoming: UploadedMediaFile[] = [];

    const remainingSlots = Math.max(0, maxFiles - files.length);
    const selectedFiles = Array.from(fileList);

    if (selectedFiles.length > remainingSlots) {
      errors.push(`You can upload up to ${maxFiles} files in total. Only the first ${remainingSlots} were added.`);
    }

    selectedFiles.slice(0, remainingSlots).forEach((file) => {
      const check = validateMediaUpload(file, allowVideo);
      if (!check.valid) {
        if (check.error) errors.push(check.error);
        return;
      }
      const id = `media-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const previewUrl = URL.createObjectURL(file);
      incoming.push({
        id,
        name: file.name,
        size: file.size,
        type: file.type,
        isVideo: check.isVideo,
        previewUrl,
        progress: 35,
      });
    });

    setUploadErrors(errors);

    if (incoming.length > 0) {
      const combined = [...files, ...incoming];
      onChange(combined);

      const addedIds = new Set(incoming.map((inc) => inc.id));
      window.setTimeout(() => {
        onChange(
          filesRef.current.map((item) =>
            addedIds.has(item.id) ? { ...item, progress: 100 } : item,
          ),
        );
      }, 280);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    processFileList(e.dataTransfer.files);
  };

  const handleRemove = (id: string) => {
    const target = files.find((f) => f.id === id);
    if (target?.previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(target.previewUrl);
    }
    onChange(files.filter((f) => f.id !== id));
  };

  return (
    <div className="space-y-4">
      <div>
        <h3 className="font-display text-lg font-bold text-[#17231C]">{heading}</h3>
        <p className="text-sm text-[#526258] mt-1">{description}</p>
      </div>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`rounded-2xl border-2 border-dashed p-6 sm:p-8 text-center transition-colors ${
          isDragging
            ? 'border-[#153F2D] bg-[#EAF2E9]'
            : 'border-[#E5EAE3] bg-[#F7F8F4] hover:border-[#245B40]/60'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          accept={allowVideo ? '.jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp,video/mp4,video/webm' : '.jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp'}
          onChange={(e) => {
            processFileList(e.target.files);
            e.target.value = '';
          }}
          className="sr-only"
          id="property-media-input"
          aria-label="Upload property photographs"
        />

        <div className="mx-auto w-12 h-12 rounded-2xl bg-[#EAF2E9] text-[#153F2D] flex items-center justify-center mb-3">
          <UploadCloud className="w-6 h-6" aria-hidden="true" />
        </div>

        <p className="text-sm font-semibold text-[#17231C]">
          Drag and drop property photographs here, or select files
        </p>
        <p className="text-xs text-[#526258] mt-1">
          Supports JPG, JPEG, PNG, WebP (up to 10 MB each){allowVideo ? ' and optional short MP4/WebM videos (up to 25 MB)' : ''}
        </p>

        <div className="mt-4">
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#153F2D] text-white text-sm font-semibold hover:bg-[#245B40] transition-colors"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>{files.length > 0 ? 'Add More Images' : 'Choose Photos'}</span>
          </button>
        </div>

        <p className="text-xs text-[#245B40] font-medium mt-4">{helperMessage}</p>
      </div>

      {uploadErrors.length > 0 && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-800 space-y-1"
        >
          {uploadErrors.map((err, i) => (
            <p key={i} className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{err}</span>
            </p>
          ))}
        </div>
      )}

      {files.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs text-[#526258]">
            <span className="font-semibold text-[#17231C] tabular-nums">
              {files.length} {files.length === 1 ? 'file' : 'files'} attached
            </span>
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="font-semibold text-[#153F2D] hover:underline"
            >
              + Add more
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3" data-testid="uploaded-media-grid">
            {files.map((file) => (
              <div
                key={file.id}
                className="relative rounded-xl border border-[#E5EAE3] bg-white overflow-hidden"
              >
                <div className="aspect-[4/3] bg-[#F7F8F4] relative overflow-hidden">
                  {file.isVideo ? (
                    <div className="w-full h-full flex flex-col items-center justify-center bg-[#153F2D] text-white p-2">
                      <Film className="w-6 h-6 text-[#F5C542]" />
                      <span className="text-[11px] mt-1">Video clip</span>
                    </div>
                  ) : (
                    <img
                      src={file.previewUrl}
                      alt={file.name}
                      className="w-full h-full object-cover"
                    />
                  )}
                  <button
                    type="button"
                    onClick={() => handleRemove(file.id)}
                    aria-label={`Remove uploaded file ${file.name}`}
                    className="absolute top-1.5 right-1.5 w-7 h-7 rounded-lg bg-black/70 text-white flex items-center justify-center hover:bg-red-700 transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="p-2">
                  <p className="text-xs font-medium text-[#17231C] truncate" title={file.name}>
                    {file.name}
                  </p>
                  <div className="flex items-center justify-between text-[11px] text-[#526258] mt-0.5 tabular-nums">
                    <span>{formatFileSize(file.size)}</span>
                    <span>{file.progress === 100 ? 'Ready' : `${file.progress}%`}</span>
                  </div>
                  <div className="mt-1.5 h-1 w-full rounded-full bg-[#EAF2E9] overflow-hidden">
                    <div
                      className="h-full bg-[#153F2D] transition-all duration-300"
                      style={{ width: `${file.progress}%` }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
