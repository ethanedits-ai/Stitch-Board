import { ChangeEvent, FormEvent, useRef, useState } from "react";
import { Camera, Loader2, X } from "lucide-react";
import { StoredImage } from "../types";
import {
  compressImageFile,
  DEFAULT_SIGNATURE,
  formatBytes,
  formatPostNumber,
} from "../lib/imageUtils";

interface ReplyFormProps {
  threadPostNo: number;
  onSubmit: (data: { body: string; image?: StoredImage }) => Promise<void>;
  onCancel: () => void;
}

export function ReplyForm({ threadPostNo, onSubmit, onCancel }: ReplyFormProps) {
  const [body, setBody] = useState(`>>${formatPostNumber(threadPostNo)}\n`);
  const [image, setImage] = useState<StoredImage | undefined>(undefined);
  const [compressing, setCompressing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  async function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setCompressing(true);
    try {
      const result = await compressImageFile(file);
      setImage(result.image);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to compress photo.");
    } finally {
      setCompressing(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = body.trim();
    if (!trimmed && !image) {
      setError("Add update notes or attach a progress photo before posting.");
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await onSubmit({ body: trimmed, image });
      onCancel();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to post reply.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-[#F0E0D6] dark:bg-[#282A2E] border border-[#D9BFB7] dark:border-[#373B41] p-3 sm:p-4 space-y-3"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-[#CC1105] dark:text-[#FF6B6B]">
          Reply to Thread No. {formatPostNumber(threadPostNo)} (Bumps thread to top)
        </span>
        <button
          type="button"
          onClick={onCancel}
          className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center text-[#6E5045] dark:text-[#969896] hover:text-[#2A150E] dark:hover:text-[#E0E2E6]"
          aria-label="Close reply form"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <textarea
        value={body}
        onChange={(e) => setBody(e.target.value)}
        rows={3}
        placeholder="Progress update, seam notes, needle/thread changes..."
        className="w-full bg-[#FFFFEE] dark:bg-[#1D1F21] border border-[#D9BFB7] dark:border-[#373B41] px-3 py-2 text-sm text-[#2A150E] dark:text-[#E0E2E6] focus:outline-none focus:border-[#117743] dark:focus:border-[#5FD38D]"
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={compressing || submitting}
            className="min-h-[40px] px-3 py-1.5 text-xs font-medium bg-[#FFFFEE] dark:bg-[#1D1F21] border border-[#D9BFB7] dark:border-[#373B41] text-[#2A150E] dark:text-[#E0E2E6] hover:bg-[#FAF0E8] dark:hover:bg-[#32353B] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            {compressing ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Camera className="w-3.5 h-3.5" />
            )}
            <span>{image ? "Change Photo" : "Attach Progress Photo"}</span>
          </button>

          {image && (
            <div className="inline-flex items-center gap-1.5 text-xs font-mono-board text-[#117743] dark:text-[#5FD38D]">
              <span className="truncate max-w-[140px]">{image.filename}</span>
              <span>({formatBytes(image.sizeBytes)})</span>
              <button
                type="button"
                onClick={() => {
                  setImage(undefined);
                  if (fileInputRef.current) fileInputRef.current.value = "";
                }}
                className="text-[#CC1105] dark:text-[#FF6B6B] hover:underline"
              >
                [Remove]
              </button>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 ml-auto">
          <span className="text-[11px] text-[#6E5045] dark:text-[#969896] hidden sm:inline">
            {DEFAULT_SIGNATURE}
          </span>
          <button
            type="submit"
            disabled={submitting || compressing}
            className="min-h-[40px] px-4 py-1.5 text-xs font-semibold bg-[#117743] hover:bg-[#0E6338] dark:bg-[#2F8F5B] dark:hover:bg-[#267A4D] text-white inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 disabled:opacity-60"
          >
            {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>Post Reply</span>
          </button>
        </div>
      </div>

      {error && (
        <p className="text-xs text-[#CC1105] dark:text-[#FF6B6B]" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}
