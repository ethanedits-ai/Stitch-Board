import { ChangeEvent, FormEvent, useEffect, useRef, useState } from "react";
import { Camera, ImagePlus, Loader2, Scissors, X } from "lucide-react";
import { BOARDS, BoardId, StoredImage } from "../types";
import { compressImageFile, formatBytes } from "../lib/imageUtils";

interface FabricScannerPanelProps {
  defaultBoard: BoardId;
  onScanAndPost: (data: {
    board: BoardId;
    subject: string;
    notes: string;
    image: StoredImage;
  }) => Promise<void>;
  onClose: () => void;
}

export function FabricScannerPanel({
  defaultBoard,
  onScanAndPost,
  onClose,
}: FabricScannerPanelProps) {
  const [board, setBoard] = useState<BoardId>(defaultBoard);
  const [subject, setSubject] = useState("");
  const [notes, setNotes] = useState("");
  const [image, setImage] = useState<StoredImage | undefined>(undefined);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [originalBytes, setOriginalBytes] = useState(0);
  const [compressing, setCompressing] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const cameraRef = useRef<HTMLInputElement | null>(null);
  const galleryRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!image?.blob) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(image.blob);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [image]);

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
      setError(err instanceof Error ? err.message : "Failed to compress photo.");
    } finally {
      setCompressing(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!image) {
      setError("Snap or choose a fabric/garment photo first.");
      return;
    }
    setError(null);
    setScanning(true);
    try {
      await onScanAndPost({
        board,
        subject: subject.trim() || `Fabric Scan: ${image.filename.replace(/\.jpg$/i, "")}`,
        notes: notes.trim(),
        image,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Fabric Scanner analysis failed.");
    } finally {
      setScanning(false);
    }
  }

  return (
    <section
      aria-label="Fabric Scanner"
      className="max-w-2xl mx-auto mb-5 bg-[#F0E0D6] dark:bg-[#282A2E] border border-[#117743] dark:border-[#5FD38D] p-3.5 sm:p-4"
    >
      <div className="flex items-center justify-between gap-2 pb-2.5 mb-3 border-b border-[#D9BFB7] dark:border-[#373B41]">
        <div className="flex items-center gap-2">
          <Scissors className="w-4 h-4 text-[#117743] dark:text-[#5FD38D]" />
          <h2 className="text-sm font-bold text-[#117743] dark:text-[#5FD38D]">
            Fabric Scanner — Quick Analyze with AI Tailor !!craft
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          disabled={scanning}
          className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center text-[#6E5045] dark:text-[#969896] hover:text-[#2A150E] dark:hover:text-[#E0E2E6]"
          aria-label="Close Fabric Scanner"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        <p className="text-xs text-[#5B4035] dark:text-[#B5B8BE]">
          Upload a close-up of thrift fabric, vintage tees, canvas, or WIP seams. StitchBoard saves the compressed photo to a new thread and immediately posts an <span className="font-mono-board font-semibold text-[#117743] dark:text-[#5FD38D]">AI Tailor !!craft</span> breakdown.
        </p>

        <input
          ref={cameraRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={handleFileSelect}
          className="hidden"
        />
        <input
          ref={galleryRef}
          type="file"
          accept="image/*"
          onChange={handleFileSelect}
          className="hidden"
        />

        <div className="flex flex-col sm:flex-row gap-3 items-start">
          {previewUrl ? (
            <div className="w-full sm:w-44 shrink-0 border border-[#D9BFB7] dark:border-[#373B41] bg-[#FFFFEE] dark:bg-[#1D1F21] p-1.5">
              <img
                src={previewUrl}
                alt="Fabric scan preview"
                className="w-full h-32 object-cover"
              />
              <div className="mt-1 flex items-center justify-between text-[11px] font-mono-board text-[#117743] dark:text-[#5FD38D]">
                <span>{formatBytes(originalBytes)} → {image ? formatBytes(image.sizeBytes) : ""}</span>
                <button
                  type="button"
                  onClick={() => setImage(undefined)}
                  disabled={scanning}
                  className="text-[#CC1105] dark:text-[#FF6B6B] hover:underline"
                >
                  [Clear]
                </button>
              </div>
            </div>
          ) : (
            <div className="w-full flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => cameraRef.current?.click()}
                disabled={compressing || scanning}
                className="flex-1 min-w-[150px] min-h-[72px] px-4 py-3 bg-[#FFFFEE] dark:bg-[#1D1F21] border border-dashed border-[#117743] dark:border-[#5FD38D] text-[#117743] dark:text-[#5FD38D] hover:bg-[#FAF0E8] dark:hover:bg-[#32353B] flex flex-col items-center justify-center gap-1 text-xs font-semibold"
              >
                <Camera className="w-5 h-5" />
                <span>Snap Fabric Photo</span>
              </button>
              <button
                type="button"
                onClick={() => galleryRef.current?.click()}
                disabled={compressing || scanning}
                className="flex-1 min-w-[150px] min-h-[72px] px-4 py-3 bg-[#FFFFEE] dark:bg-[#1D1F21] border border-dashed border-[#D9BFB7] dark:border-[#373B41] text-[#2A150E] dark:text-[#E0E2E6] hover:bg-[#FAF0E8] dark:hover:bg-[#32353B] flex flex-col items-center justify-center gap-1 text-xs font-semibold"
              >
                <ImagePlus className="w-5 h-5" />
                <span>Pick from Gallery</span>
              </button>
            </div>
          )}

          {previewUrl && (
            <div className="flex-1 w-full space-y-2.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label
                    htmlFor="scan-board"
                    className="block text-xs font-semibold text-[#2A150E] dark:text-[#E0E2E6] mb-1"
                  >
                    Board
                  </label>
                  <select
                    id="scan-board"
                    value={board}
                    onChange={(e) => setBoard(e.target.value as BoardId)}
                    disabled={scanning}
                    className="w-full min-h-[40px] bg-[#FFFFEE] dark:bg-[#1D1F21] border border-[#D9BFB7] dark:border-[#373B41] px-2.5 py-1.5 text-xs font-mono-board text-[#2A150E] dark:text-[#E0E2E6]"
                  >
                    {BOARDS.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.slug} — {b.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="scan-subject"
                    className="block text-xs font-semibold text-[#2A150E] dark:text-[#E0E2E6] mb-1"
                  >
                    Project Title (Optional)
                  </label>
                  <input
                    id="scan-subject"
                    type="text"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    disabled={scanning}
                    placeholder="e.g. Thrift Store Denim Panel"
                    className="w-full min-h-[40px] bg-[#FFFFEE] dark:bg-[#1D1F21] border border-[#D9BFB7] dark:border-[#373B41] px-2.5 py-1.5 text-xs text-[#2A150E] dark:text-[#E0E2E6]"
                  />
                </div>
              </div>
              <div>
                <label
                  htmlFor="scan-notes"
                  className="block text-xs font-semibold text-[#2A150E] dark:text-[#E0E2E6] mb-1"
                >
                  Quick Notes for AI Tailor (Optional)
                </label>
                <textarea
                  id="scan-notes"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  disabled={scanning}
                  placeholder="e.g. Thinking throw pillow with paracord piping or crossbody sling..."
                  className="w-full bg-[#FFFFEE] dark:bg-[#1D1F21] border border-[#D9BFB7] dark:border-[#373B41] px-2.5 py-1.5 text-xs text-[#2A150E] dark:text-[#E0E2E6]"
                />
              </div>
            </div>
          )}
        </div>

        {compressing && (
          <div className="flex items-center gap-2 text-xs font-mono-board text-[#6E5045] dark:text-[#969896]">
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            <span>Compressing photo via HTML5 Canvas...</span>
          </div>
        )}

        {error && (
          <p className="text-xs text-[#CC1105] dark:text-[#FF6B6B]" role="alert">
            {error}
          </p>
        )}

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#D9BFB7] dark:border-[#373B41]">
          <button
            type="button"
            onClick={onClose}
            disabled={scanning}
            className="min-h-[40px] px-3 py-1.5 text-xs font-medium text-[#6E5045] dark:text-[#969896]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!image || compressing || scanning}
            className="min-h-[42px] px-4 py-2 text-xs font-semibold bg-[#117743] hover:bg-[#0E6338] dark:bg-[#2F8F5B] dark:hover:bg-[#267A4D] text-white inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 disabled:opacity-50"
          >
            {scanning ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Analyzing with AI Tailor !!craft...</span>
              </>
            ) : (
              <>
                <Scissors className="w-3.5 h-3.5" />
                <span>Scan &amp; Post to Board</span>
              </>
            )}
          </button>
        </div>
      </form>
    </section>
  );
}
