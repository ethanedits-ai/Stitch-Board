import { MessageSquare, Scissors } from "lucide-react";
import { ThreadPost } from "../types";
import { formatPostNumber } from "../lib/imageUtils";
import { BoardImage } from "./BoardImage";

interface CatalogGridProps {
  threads: ThreadPost[];
  onSelectThread: (threadId: number) => void;
}

export function CatalogGrid({ threads, onSelectThread }: CatalogGridProps) {
  if (threads.length === 0) {
    return (
      <div className="border border-[#D9BFB7] dark:border-[#373B41] bg-[#F0E0D6] dark:bg-[#282A2E] p-8 text-center text-sm text-[#6E5045] dark:text-[#969896]">
        No build threads on this board yet. Start a new thread or scan a fabric swatch above.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
      {threads.map((thread) => {
        const imageCount =
          (thread.image ? 1 : 0) +
          thread.replies.filter((r) => Boolean(r.image)).length;
        const aiCount = thread.replies.filter((r) => r.isAi).length;

        return (
          <button
            key={thread.id}
            type="button"
            onClick={() => onSelectThread(thread.id)}
            className="text-left flex flex-col border border-[#D9BFB7] dark:border-[#373B41] bg-[#F0E0D6] dark:bg-[#282A2E] hover:border-[#800000] dark:hover:border-[#81A2BE] transition-colors p-2.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#117743]"
          >
            {thread.image ? (
              <BoardImage
                image={thread.image}
                alt={thread.subject}
                compactThumbnailOnly
              />
            ) : (
              <div className="w-full aspect-[4/3] flex items-center justify-center bg-[#E9D7CB] dark:bg-[#1D1F21] border border-[#D9BFB7] dark:border-[#373B41] text-xs font-mono-board text-[#6E5045] dark:text-[#969896]">
                No Photo
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-1 mt-2 text-[11px] font-mono-board text-[#6E5045] dark:text-[#969896]">
              <span>/{thread.board}/</span>
              <span className="inline-flex items-center gap-2">
                <span className="inline-flex items-center gap-0.5">
                  <MessageSquare className="w-3 h-3" />
                  R:{thread.replies.length}
                </span>
                <span>I:{imageCount}</span>
                {aiCount > 0 && (
                  <span className="inline-flex items-center gap-0.5 text-[#117743] dark:text-[#5FD38D]">
                    <Scissors className="w-3 h-3" />
                    {aiCount}
                  </span>
                )}
              </span>
            </div>

            <h3 className="mt-1 text-xs sm:text-[13px] font-bold text-[#CC1105] dark:text-[#FF6B6B] line-clamp-2 leading-snug">
              {thread.subject}
            </h3>

            <p className="mt-1 text-xs text-[#2A150E] dark:text-[#D4D7DD] line-clamp-3 leading-snug">
              {thread.body}
            </p>

            <span className="mt-auto pt-2 text-[11px] font-mono-board text-[#6E5045] dark:text-[#969896]">
              No. {formatPostNumber(thread.postNo)}
            </span>
          </button>
        );
      })}
    </div>
  );
}
