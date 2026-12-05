import { ChangeEvent, FormEvent, useRef, useState } from "react";
import { Camera, ImagePlus, Loader2, X } from "lucide-react";
import { BOARDS, BoardId, StoredImage } from "../types";
import { compressImageFile, DEFAULT_SIGNATURE, formatBytes } from "../lib/imageUtils";

interface NewThreadFormProps {
  defaultBoard: BoardId;
  onCreateThread: (data: {
    board: BoardId;
    subject: string;
    body: string;
    image?: StoredImage;
  }) => Promise<void>;
  onClose: () => void;
}

export function NewThreadForm({
  defaultBoard,
  onCreateThread,
  onClose,
}: NewThreadFormProps) {
  const [board, setBoard] = useState<BoardId>(defaultBoard);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [image, setImage] = useState<StoredImage | undefined>(undefined);
  const [originalBytes, setOriginalBytes] = useState<number>(0);
  const [compressing, setCompressing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);

  async function handleFileSelect(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setCompressing(true);
    try {
      const result = await compressImageFile(file);
      setImage(result.image);
      setOriginalBytes(result.originalBytes);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not process selected photo.");
    } finally {
      setCompressing(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!subject.trim() && !body.trim() && !image) {
      setError("Enter a subject, build notes, or attach a project photo.");
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await onCreateThread({
        board,
        subject: subject.trim() || "Untitled Build Log",
        body: body.trim(),
        image,
      });
      setSubject("");
      setBody("");
      setImage(undefined);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save thread.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section
      aria-label="Start a New Thread"
      className="max-w-2xl mx-auto mb-5 bg-[#F0E0D6] dark:bg-[#282A2E] border border-[#D9BFB7] dark:border-[#373B41] p-3.5 sm:p-4"
    >
      <div className="flex items-center justify-between gap-2 pb-2.5 mb-3 border-b border-[#D9BFB7] dark:border-[#373B41]">
        <h2 className="text-sm font-bold text-[#CC1105] dark:text-[#FF6B6B]">
          Start a New Build Thread
        </h2>
        <button
          type="button"
          onClick={onClose}
          className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center text-[#6E5045] dark:text-[#969896] hover:text-[#2A150E] dark:hover:text-[#E0E2E6]"
          aria-label="Close new thread form"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div className="sm:col-span-2">
            <label
              htmlFor="new-thread-subject"
              className="block text-xs font-semibold text-[#2A150E] dark:text-[#E0E2E6] mb-1"
            >
              Subject
            </label>
            <input
              id="new-thread-subject"
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g. Vintage Wool Blanket Tote + Cord Locks"
              className="w-full min-h-[40px] bg-[#FFFFEE] dark:bg-[#1D1F21] border border-[#D9BFB7] dark:border-[#373B41] px-2.5 py-1.5 text-sm text-[#2A150E] dark:text-[#E0E2E6] focus:outline-none focus:border-[#117743] dark:focus:border-[#5FD38D]"
            />
          </div>

          <div>
            <label
              htmlFor="new-thread-board"
              className="block text-xs font-semibold text-[#2A150E] dark:text-[#E0E2E6] mb-1"
            >
              Board
            </label>
            <select
              id="new-thread-board"
              value={board}
              onChange={(e) => setBoard(e.target.value as BoardId)}
              className="w-full min-h-[40px] bg-[#FFFFEE] dark:bg-[#1D1F21] border border-[#D9BFB7] dark:border-[#373B41] px-2.5 py-1.5 text-sm font-mono-board text-[#2A150E] dark:text-[#E0E2E6] focus:outline-none focus:border-[#117743] dark:focus:border-[#5FD38D]"
            >
              {BOARDS.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.slug} — {b.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label
            htmlFor="new-thread-body"
            className="block text-xs font-semibold text-[#2A150E] dark:text-[#E0E2E6] mb-1"
          >
            Build Notes
          </label>
          <textarea
            id="new-thread-body"
            rows={4}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Describe fabric weight, seam plan, stitch length, or what mod ideas you want..."
            className="w-full bg-[#FFFFEE] dark:bg-[#1D1F21] border border-[#D9BFB7] dark:border-[#373B41] px-2.5 py-2 text-sm text-[#2A150E] dark:text-[#E0E2E6] focus:outline-none focus:border-[#117743] dark:focus:border-[#5FD38D]"
          />
        </div>

        <div>
          <span className="block text-xs font-semibold text-[#2A150E] dark:text-[#E0E2E6] mb-1">
            Photo Upload (Compressed via Canvas to IndexedDB)
          </span>
          <input
            ref={galleryInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileSelect}
            className="hidden"
          />
          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handleFileSelect}
            className="hidden"
          />

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => cameraInputRef.current?.click()}
              disabled={compressing || submitting}
              className="min-h-[42px] px-3 py-1.5 text-xs font-medium bg-[#FFFFEE] dark:bg-[#1D1F21] border border-[#D9BFB7] dark:border-[#373B41] text-[#2A150E] dark:text-[#E0E2E6] hover:bg-[#FAF0E8] dark:hover:bg-[#32353B] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Camera className="w-4 h-4" />
              <span>Take Photo</span>
            </button>

            <button
              type="button"
              onClick={() => galleryInputRef.current?.click()}
              disabled={compressing || submitting}
              className="min-h-[42px] px-3 py-1.5 text-xs font-medium bg-[#FFFFEE] dark:bg-[#1D1F21] border border-[#D9BFB7] dark:border-[#373B41] text-[#2A150E] dark:text-[#E0E2E6] hover:bg-[#FAF0E8] dark:hover:bg-[#32353B] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <ImagePlus className="w-4 h-4" />
              <span>Choose Image</span>
            </button>

            {compressing && (
              <span className="inline-flex items-center gap-1.5 text-xs font-mono-board text-[#6E5045] dark:text-[#969896]">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Compressing...</span>
              </span>
            )}

            {image && !compressing && (
              <div className="flex flex-wrap items-center gap-2 text-xs font-mono-board text-[#117743] dark:text-[#5FD38D]">
                <span className="truncate max-w-[180px]">{image.filename}</span>
                <span>
                  ({formatBytes(originalBytes)} → {formatBytes(image.sizeBytes)})
                </span>
                <button
                  type="button"
                  onClick={() => setImage(undefined)}
                  className="text-[#CC1105] dark:text-[#FF6B6B] hover:underline"
                >
                  [Clear]
                </button>
              </div>
            )}
          </div>
        </div>

        {error && (
          <p className="text-xs text-[#CC1105] dark:text-[#FF6B6B]" role="alert">
            {error}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#D9BFB7] dark:border-[#373B41]">
          <span className="text-xs text-[#117743] dark:text-[#5FD38D] font-semibold">
            {DEFAULT_SIGNATURE}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] px-3 py-1.5 text-xs font-medium text-[#6E5045] dark:text-[#969896] hover:text-[#2A150E] dark:hover:text-[#E0E2E6]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || compressing}
              className="min-h-[42px] px-4 py-2 text-xs font-semibold bg-[#CC1105] hover:bg-[#A60E04] dark:bg-[#D64541] dark:hover:bg-[#BD3632] text-white inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Post New Thread</span>
            </button>
          </div>
        </div>
      </form>
    </section>
  );
}
