import { useEffect, useState } from "react";
import { ImageOff, Maximize2, Minimize2 } from "lucide-react";
import { StoredImage } from "../types";
import { formatBytes } from "../lib/imageUtils";

interface BoardImageProps {
  image: StoredImage;
  alt: string;
  compactThumbnailOnly?: boolean;
}

export function BoardImage({
  image,
  alt,
  compactThumbnailOnly = false,
}: BoardImageProps) {
  const [src, setSrc] = useState<string | null>(image.staticUrl ?? null);
  const [expanded, setExpanded] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
    if (image.blob) {
      const url = URL.createObjectURL(image.blob);
      setSrc(url);
      return () => {
        URL.revokeObjectURL(url);
      };
    }
    setSrc(image.staticUrl ?? null);
  }, [image.blob, image.staticUrl]);

  if (compactThumbnailOnly) {
    return (
      <div className="relative w-full aspect-[4/3] overflow-hidden bg-[#E9D7CB] dark:bg-[#1D1F21] border border-[#D9BFB7] dark:border-[#373B41]">
        {src && !failed ? (
          <img
            src={src}
            alt={alt}
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center gap-1.5 p-3 text-xs text-[#705348] dark:text-[#969896]">
            <ImageOff className="w-5 h-5" />
            <span className="truncate max-w-full">{image.filename}</span>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className={expanded ? "w-full my-2" : "shrink-0"}>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] sm:text-xs text-[#6E5045] dark:text-[#969896] mb-1 font-mono-board">
        <span className="truncate max-w-[200px] sm:max-w-[320px]">
          File: <span className="underline decoration-[#D9BFB7] dark:decoration-[#4A4E57]">{image.filename}</span>
        </span>
        <span>
          ({formatBytes(image.sizeBytes)}, {image.width}×{image.height})
        </span>
      </div>

      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        aria-expanded={expanded}
        aria-label={expanded ? `Collapse ${image.filename}` : `Expand ${image.filename}`}
        className={`group relative block text-left border border-[#D9BFB7] dark:border-[#373B41] bg-[#E9D7CB] dark:bg-[#1D1F21] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#117743] transition-transform duration-150 ${
          expanded
            ? "w-full max-w-3xl"
            : "w-[140px] sm:w-[210px] hover:opacity-95"
        }`}
      >
        {src && !failed ? (
          <img
            src={src}
            alt={alt}
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
            className={
              expanded
                ? "w-full h-auto max-h-[80vh] object-contain mx-auto bg-black/5 dark:bg-black/30"
                : "w-full h-auto max-h-[180px] sm:max-h-[210px] object-cover"
            }
          />
        ) : (
          <div className="w-full min-h-[110px] flex flex-col items-center justify-center gap-1.5 p-3 text-xs text-[#705348] dark:text-[#969896]">
            <ImageOff className="w-5 h-5" />
            <span className="truncate max-w-full">{image.filename}</span>
          </div>
        )}

        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[11px] font-mono-board bg-[#FFFFEE]/90 dark:bg-[#1D1F21]/90 text-[#2A150E] dark:text-[#E0E2E6] border-t border-r border-[#D9BFB7] dark:border-[#373B41] absolute bottom-0 left-0 opacity-90 group-hover:opacity-100">
          {expanded ? (
            <>
              <Minimize2 className="w-3 h-3" />
              <span>Collapse</span>
            </>
          ) : (
            <>
              <Maximize2 className="w-3 h-3" />
              <span>Expand</span>
            </>
          )}
        </span>
      </button>
    </div>
  );
}
