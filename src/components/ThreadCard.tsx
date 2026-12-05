import { Fragment, useState } from "react";
import { Loader2, MessageSquarePlus, Scissors, Trash2 } from "lucide-react";
import { ReplyPost, StoredImage, ThreadPost } from "../types";
import {
  DEFAULT_SIGNATURE,
  formatBoardTimestamp,
  formatPostNumber,
} from "../lib/imageUtils";
import { BoardImage } from "./BoardImage";
import { AiTailorCard } from "./AiTailorCard";
import { ReplyForm } from "./ReplyForm";

interface ThreadCardProps {
  thread: ThreadPost;
  isFocusedView?: boolean;
  onFocusThread?: (threadId: number | null) => void;
  onAddReply: (
    threadId: number,
    data: { body: string; image?: StoredImage }
  ) => Promise<void>;
  onAskAiMod: (
    thread: ThreadPost,
    targetPost: { postNo: number; image: StoredImage; notes: string }
  ) => Promise<void>;
  onDeleteThread: (threadId: number) => Promise<void>;
  aiAnalyzingPostNo: number | null;
  aiError?: string | null;
}

function renderFormattedBody(text: string) {
  const lines = text.split("\n");
  return lines.map((line, i) => {
    const isGreentext = line.trimStart().startsWith(">") && !line.trimStart().startsWith(">>");
    const parts = line.split(/(>>\d+)/g);

    return (
      <Fragment key={i}>
        <span
          className={
            isGreentext ? "text-[#789922] dark:text-[#B5BD68]" : undefined
          }
        >
          {parts.map((part, idx) =>
            /^>>\d+$/.test(part) ? (
              <span
                key={idx}
                className="font-mono-board text-[#800000] dark:text-[#DE935F] underline decoration-dotted"
              >
                {part}
              </span>
            ) : (
              <Fragment key={idx}>{part}</Fragment>
            )
          )}
        </span>
        {i < lines.length - 1 && <br />}
      </Fragment>
    );
  });
}

export function ThreadCard({
  thread,
  isFocusedView = false,
  onFocusThread,
  onAddReply,
  onAskAiMod,
  onDeleteThread,
  aiAnalyzingPostNo,
  aiError,
}: ThreadCardProps) {
  const [replyOpen, setReplyOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const isThreadBusyWithAi =
    aiAnalyzingPostNo === thread.postNo ||
    thread.replies.some((r) => r.postNo === aiAnalyzingPostNo);

  return (
    <article
      id={`t${thread.postNo}`}
      className="pt-4 pb-6 border-b border-[#D9BFB7] dark:border-[#373B41]"
    >
      {/* OP Post */}
      <div className="space-y-2">
        {/* OP Header */}
        <header className="flex flex-wrap items-center gap-x-2 gap-y-1.5 text-xs sm:text-[13px]">
          <span className="font-mono-board text-[#6E5045] dark:text-[#969896]">
            /{thread.board}/
          </span>
          <h3 className="font-bold text-[#CC1105] dark:text-[#FF6B6B] text-sm sm:text-[15px]">
            {thread.subject}
          </h3>
          <span className="font-bold text-[#117743] dark:text-[#5FD38D]">
            {thread.author}
          </span>
          <span className="font-mono-board text-[#6E5045] dark:text-[#969896]">
            {formatBoardTimestamp(thread.createdAt)}
          </span>
          <span className="font-mono-board text-[#2A150E] dark:text-[#E0E2E6]">
            No. {formatPostNumber(thread.postNo)}
          </span>

          <div className="flex flex-wrap items-center gap-1.5 sm:ml-auto">
            {onFocusThread && (
              <button
                type="button"
                onClick={() =>
                  onFocusThread(isFocusedView ? null : thread.id)
                }
                className="min-h-[36px] px-2.5 py-1 text-xs font-mono-board text-[#800000] dark:text-[#81A2BE] hover:underline whitespace-nowrap shrink-0"
              >
                {isFocusedView ? "[Back to Board]" : "[Open]"}
              </button>
            )}

            <button
              type="button"
              onClick={() => setReplyOpen((prev) => !prev)}
              className="min-h-[40px] px-3 py-1 text-xs font-semibold bg-[#F0E0D6] dark:bg-[#282A2E] border border-[#D9BFB7] dark:border-[#373B41] text-[#2A150E] dark:text-[#E0E2E6] hover:border-[#800000] dark:hover:border-[#81A2BE] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <MessageSquarePlus className="w-3.5 h-3.5" />
              <span>[Reply]</span>
            </button>

            {thread.image && (
              <button
                type="button"
                disabled={aiAnalyzingPostNo !== null}
                onClick={() =>
                  onAskAiMod(thread, {
                    postNo: thread.postNo,
                    image: thread.image!,
                    notes: thread.body,
                  })
                }
                className="min-h-[40px] px-3 py-1 text-xs font-semibold bg-[#117743] hover:bg-[#0E6338] dark:bg-[#2F8F5B] dark:hover:bg-[#267A4D] text-white inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 disabled:opacity-60"
              >
                {aiAnalyzingPostNo === thread.postNo ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Scissors className="w-3.5 h-3.5" />
                )}
                <span>[Ask AI Mod]</span>
              </button>
            )}

            {!confirmDelete ? (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                aria-label={`Delete thread No. ${formatPostNumber(thread.postNo)}`}
                className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center text-[#6E5045] dark:text-[#969896] hover:text-[#CC1105] dark:hover:text-[#FF6B6B]"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            ) : (
              <span className="inline-flex items-center gap-1 text-xs font-mono-board">
                <button
                  type="button"
                  onClick={() => onDeleteThread(thread.id)}
                  className="min-h-[36px] px-2 bg-[#CC1105] text-white font-semibold"
                >
                  Delete
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="min-h-[36px] px-2 bg-[#F0E0D6] dark:bg-[#282A2E] border border-[#D9BFB7] dark:border-[#373B41]"
                >
                  Cancel
                </button>
              </span>
            )}
          </div>
        </header>

        {/* OP Content */}
        <div className="flex flex-col sm:flex-row sm:items-start gap-3 sm:gap-4">
          {thread.image && (
            <BoardImage image={thread.image} alt={thread.subject} />
          )}

          <div className="flex-1 min-w-0 space-y-2.5">
            {thread.body && (
              <div className="text-sm sm:text-[15px] leading-relaxed text-[#2A150E] dark:text-[#E0E2E6] break-words">
                {renderFormattedBody(thread.body)}
              </div>
            )}
            <footer className="text-xs text-[#6E5045] dark:text-[#969896] font-mono-board">
              {DEFAULT_SIGNATURE}
            </footer>
          </div>
        </div>
      </div>

      {/* AI Loading / Error Banner */}
      {isThreadBusyWithAi && (
        <div className="mt-3 sm:ml-6 bg-[#F0E0D6] dark:bg-[#282A2E] border border-[#117743] dark:border-[#5FD38D] px-3.5 py-2.5 flex items-center gap-2 text-xs text-[#117743] dark:text-[#5FD38D]">
          <Loader2 className="w-4 h-4 animate-spin shrink-0" />
          <span>
            <span className="font-semibold font-mono-board">AI Tailor !!craft</span> is inspecting fabric grain, seams &amp; hardware placement...
          </span>
        </div>
      )}

      {aiError && (
        <div
          role="alert"
          className="mt-3 sm:ml-6 bg-[#F0E0D6] dark:bg-[#282A2E] border border-[#CC1105] dark:border-[#FF6B6B] px-3.5 py-2.5 text-xs text-[#CC1105] dark:text-[#FF6B6B]"
        >
          {aiError}
        </div>
      )}

      {/* Replies List */}
      {thread.replies.length > 0 && (
        <div className="mt-3.5 sm:ml-6 space-y-2.5">
          {thread.replies.map((reply: ReplyPost) =>
            reply.isAi && reply.aiAnalysis ? (
              <AiTailorCard key={reply.postNo} reply={reply} />
            ) : (
              <div
                key={reply.postNo}
                id={`p${reply.postNo}`}
                className="bg-[#F0E0D6] dark:bg-[#282A2E] border border-[#D9BFB7] dark:border-[#373B41] px-3.5 py-3 text-sm"
              >
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs sm:text-[13px] mb-2">
                  <span className="font-mono-board text-[#6E5045] dark:text-[#969896]">
                    &gt;&gt;
                  </span>
                  <span className="font-bold text-[#117743] dark:text-[#5FD38D]">
                    {reply.author}
                  </span>
                  <span className="font-mono-board text-[#6E5045] dark:text-[#969896]">
                    {formatBoardTimestamp(reply.createdAt)}
                  </span>
                  <span className="font-mono-board text-[#2A150E] dark:text-[#E0E2E6]">
                    No. {formatPostNumber(reply.postNo)}
                  </span>

                  {reply.image && (
                    <button
                      type="button"
                      disabled={aiAnalyzingPostNo !== null}
                      onClick={() =>
                        onAskAiMod(thread, {
                          postNo: reply.postNo,
                          image: reply.image!,
                          notes: reply.body || thread.body,
                        })
                      }
                      className="min-h-[36px] px-2.5 py-1 text-xs font-semibold bg-[#117743] hover:bg-[#0E6338] dark:bg-[#2F8F5B] dark:hover:bg-[#267A4D] text-white inline-flex items-center gap-1 whitespace-nowrap shrink-0 sm:ml-auto disabled:opacity-60"
                    >
                      {aiAnalyzingPostNo === reply.postNo ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : (
                        <Scissors className="w-3 h-3" />
                      )}
                      <span>[Ask AI Mod]</span>
                    </button>
                  )}
                </div>

                <div className="flex flex-col sm:flex-row sm:items-start gap-3">
                  {reply.image && (
                    <BoardImage
                      image={reply.image}
                      alt={`Reply No. ${formatPostNumber(reply.postNo)}`}
                    />
                  )}
                  <div className="flex-1 min-w-0 space-y-2">
                    {reply.body && (
                      <div className="text-sm leading-relaxed text-[#2A150E] dark:text-[#E0E2E6] break-words">
                        {renderFormattedBody(reply.body)}
                      </div>
                    )}
                    <div className="text-[11px] font-mono-board text-[#6E5045] dark:text-[#969896]">
                      {DEFAULT_SIGNATURE}
                    </div>
                  </div>
                </div>
              </div>
            )
          )}
        </div>
      )}

      {/* Inline Reply Form */}
      {replyOpen && (
        <div className="mt-3 sm:ml-6">
          <ReplyForm
            threadPostNo={thread.postNo}
            onSubmit={async (data) => {
              await onAddReply(thread.id, data);
            }}
            onCancel={() => setReplyOpen(false)}
          />
        </div>
      )}
    </article>
  );
}
