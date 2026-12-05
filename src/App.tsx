import { useCallback, useEffect, useMemo, useState } from "react";
import { LayoutGrid, List, Moon, Plus, Scissors, Sun } from "lucide-react";
import { BOARDS, BoardFilter, BoardId, StoredImage, ThreadPost } from "./types";
import {
  addReplyToThread,
  createThread,
  deleteThreadById,
  initAndGetThreads,
} from "./lib/db";
import { requestAiTailorAnalysis } from "./lib/api";
import { DEFAULT_SIGNATURE } from "./lib/imageUtils";
import { NewThreadForm } from "./components/NewThreadForm";
import { FabricScannerPanel } from "./components/FabricScannerPanel";
import { ThreadCard } from "./components/ThreadCard";
import { CatalogGrid } from "./components/CatalogGrid";

type ActivePanel = "none" | "new-thread" | "fabric-scanner";

export default function App() {
  const [threads, setThreads] = useState<ThreadPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [boardError, setBoardError] = useState<string | null>(null);

  const [activeBoard, setActiveBoard] = useState<BoardFilter>("all");
  const [catalogView, setCatalogView] = useState(false);
  const [focusedThreadId, setFocusedThreadId] = useState<number | null>(null);
  const [activePanel, setActivePanel] = useState<ActivePanel>("none");

  const [darkMode, setDarkMode] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return localStorage.getItem("stitchboard_theme") === "dark";
  });

  const [aiAnalyzingPostNo, setAiAnalyzingPostNo] = useState<number | null>(null);
  const [aiErrorByThread, setAiErrorByThread] = useState<Record<number, string>>({});

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add("dark");
      localStorage.setItem("stitchboard_theme", "dark");
    } else {
      root.classList.remove("dark");
      localStorage.setItem("stitchboard_theme", "light");
    }
  }, [darkMode]);

  const loadThreads = useCallback(async () => {
    try {
      setBoardError(null);
      const data = await initAndGetThreads();
      setThreads(data);
    } catch (err) {
      setBoardError(
        err instanceof Error ? err.message : "Failed to load build logs from IndexedDB."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadThreads();
  }, [loadThreads]);

  const filteredThreads = useMemo(() => {
    const sorted = [...threads].sort((a, b) => b.bumpedAt - a.bumpedAt);
    if (focusedThreadId !== null) {
      return sorted.filter((t) => t.id === focusedThreadId);
    }
    if (activeBoard === "all") return sorted;
    return sorted.filter((t) => t.board === activeBoard);
  }, [threads, activeBoard, focusedThreadId]);

  const activeBoardMeta = useMemo(() => {
    if (activeBoard === "all") {
      return {
        slug: "/diy/",
        title: "StitchBoard — All Boards",
        description:
          "Soft-goods build logs, upcycling mods, piping trials & tailored pattern notes.",
      };
    }
    const found = BOARDS.find((b) => b.id === activeBoard)!;
    return {
      slug: found.slug,
      title: `StitchBoard — ${found.label}`,
      description: found.description,
    };
  }, [activeBoard]);

  const defaultComposeBoard: BoardId =
    activeBoard === "all" ? "mods" : activeBoard;

  async function handleCreateThread(data: {
    board: BoardId;
    subject: string;
    body: string;
    image?: StoredImage;
  }) {
    const created = await createThread({
      board: data.board,
      subject: data.subject,
      body: data.body,
      author: "Ethan's Edits",
      image: data.image,
    });
    setThreads((prev) => [created, ...prev]);
    setFocusedThreadId(null);
    setCatalogView(false);
  }

  async function handleAddReply(
    threadId: number,
    data: { body: string; image?: StoredImage }
  ) {
    const updated = await addReplyToThread(threadId, {
      author: "Ethan's Edits",
      body: data.body,
      image: data.image,
    });
    setThreads((prev) =>
      prev
        .map((t) => (t.id === updated.id ? updated : t))
        .sort((a, b) => b.bumpedAt - a.bumpedAt)
    );
  }

  async function handleAskAiMod(
    thread: ThreadPost,
    targetPost: { postNo: number; image: StoredImage; notes: string }
  ) {
    setAiAnalyzingPostNo(targetPost.postNo);
    setAiErrorByThread((prev) => {
      const next = { ...prev };
      delete next[thread.id];
      return next;
    });

    try {
      const analysis = await requestAiTailorAnalysis({
        image: targetPost.image,
        notes: targetPost.notes,
        board: thread.board,
        subject: thread.subject,
      });

      const updated = await addReplyToThread(thread.id, {
        author: "AI Tailor",
        tripcode: "!!craft",
        isAi: true,
        aiAnalysis: analysis,
        targetPostNo: targetPost.postNo,
      });

      setThreads((prev) =>
        prev
          .map((t) => (t.id === updated.id ? updated : t))
          .sort((a, b) => b.bumpedAt - a.bumpedAt)
      );
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "AI Tailor !!craft failed to analyze this photo.";
      setAiErrorByThread((prev) => ({ ...prev, [thread.id]: message }));
    } finally {
      setAiAnalyzingPostNo(null);
    }
  }

  async function handleScanAndPost(data: {
    board: BoardId;
    subject: string;
    notes: string;
    image: StoredImage;
  }) {
    const created = await createThread({
      board: data.board,
      subject: data.subject,
      body:
        data.notes ||
        "Quick fabric scan — looking for weave assessment, build concepts, and hardware placement.",
      author: "Ethan's Edits",
      image: data.image,
    });

    setThreads((prev) => [created, ...prev]);
    setActiveBoard("all");
    setCatalogView(false);
    setFocusedThreadId(created.id);

    try {
      const analysis = await requestAiTailorAnalysis({
        image: data.image,
        notes: data.notes,
        board: data.board,
        subject: data.subject,
      });

      const updated = await addReplyToThread(created.id, {
        author: "AI Tailor",
        tripcode: "!!craft",
        isAi: true,
        aiAnalysis: analysis,
        targetPostNo: created.postNo,
      });

      setThreads((prev) =>
        prev
          .map((t) => (t.id === updated.id ? updated : t))
          .sort((a, b) => b.bumpedAt - a.bumpedAt)
      );
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Thread saved, but AI Tailor analysis failed.";
      setAiErrorByThread((prev) => ({ ...prev, [created.id]: message }));
    }
  }

  async function handleDeleteThread(threadId: number) {
    await deleteThreadById(threadId);
    setThreads((prev) => prev.filter((t) => t.id !== threadId));
    if (focusedThreadId === threadId) {
      setFocusedThreadId(null);
    }
  }

  function handleSelectBoard(board: BoardFilter) {
    setActiveBoard(board);
    setFocusedThreadId(null);
  }

  function handleSelectCatalogThread(threadId: number) {
    setFocusedThreadId(threadId);
    setCatalogView(false);
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FFFFEE] dark:bg-[#1D1F21] text-[#2A150E] dark:text-[#E0E2E6]">
      {/* Compact Sticky Top Board Bar */}
      <header className="sticky top-0 z-30 h-12 px-3 sm:px-6 bg-[#F0E0D6]/95 dark:bg-[#282A2E]/95 backdrop-blur-sm border-b border-[#D9BFB7] dark:border-[#373B41] flex items-center justify-between gap-3 sm:gap-6">
        <button
          type="button"
          onClick={() => {
            setActiveBoard("all");
            setFocusedThreadId(null);
            setCatalogView(false);
          }}
          className="text-sm sm:text-base font-bold text-[#800000] dark:text-[#FF6B6B] whitespace-nowrap shrink-0 hover:underline focus-visible:outline-2 focus-visible:outline-[#117743]"
        >
          StitchBoard
        </button>

        {/* Classic Bracketed Board Nav */}
        <nav
          aria-label="Board navigation"
          className="flex items-center gap-1 sm:gap-2 overflow-x-auto no-scrollbar text-xs sm:text-[13px] font-mono-board"
        >
          <button
            type="button"
            onClick={() => handleSelectBoard("all")}
            className={`min-h-[36px] px-1.5 whitespace-nowrap shrink-0 transition-colors ${
              activeBoard === "all" && focusedThreadId === null
                ? "font-bold text-[#CC1105] dark:text-[#FF6B6B] underline"
                : "text-[#800000] dark:text-[#81A2BE] hover:underline"
            }`}
          >
            [All]
          </button>
          {BOARDS.map((b) => (
            <button
              key={b.id}
              type="button"
              onClick={() => handleSelectBoard(b.id)}
              className={`min-h-[36px] px-1.5 whitespace-nowrap shrink-0 transition-colors ${
                activeBoard === b.id && focusedThreadId === null
                  ? "font-bold text-[#CC1105] dark:text-[#FF6B6B] underline"
                  : "text-[#800000] dark:text-[#81A2BE] hover:underline"
              }`}
            >
              [{b.slug}]
            </button>
          ))}
        </nav>

        {/* Right Controls: Catalog Toggle & Dark Mode */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              setCatalogView((prev) => !prev);
              setFocusedThreadId(null);
            }}
            aria-pressed={catalogView}
            className={`min-h-[36px] px-2.5 text-xs font-mono-board border whitespace-nowrap shrink-0 inline-flex items-center gap-1 ${
              catalogView
                ? "bg-[#117743] dark:bg-[#2F8F5B] text-white border-[#117743] dark:border-[#2F8F5B]"
                : "bg-[#FFFFEE] dark:bg-[#1D1F21] text-[#800000] dark:text-[#81A2BE] border-[#D9BFB7] dark:border-[#373B41] hover:border-[#800000]"
            }`}
          >
            {catalogView ? (
              <>
                <List className="w-3.5 h-3.5" />
                <span>[Index]</span>
              </>
            ) : (
              <>
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>[Catalog]</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setDarkMode((prev) => !prev)}
            aria-label={darkMode ? "Switch to Yotsuba Light mode" : "Switch to Dark mode"}
            title={darkMode ? "Yotsuba Light Mode" : "Dark Workshop Mode"}
            className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center bg-[#FFFFEE] dark:bg-[#1D1F21] border border-[#D9BFB7] dark:border-[#373B41] text-[#2A150E] dark:text-[#E0E2E6] hover:border-[#800000] dark:hover:border-[#81A2BE]"
          >
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Yotsuba Masthead & Action Toolbar */}
      <div className="yotsuba-header-bg border-b border-[#D9BFB7] dark:border-[#373B41] px-4 py-5 sm:py-6">
        <div className="max-w-5xl mx-auto text-center space-y-2">
          <p className="text-xs font-mono-board text-[#800000] dark:text-[#DE935F]">
            {activeBoardMeta.slug} · {DEFAULT_SIGNATURE}
          </p>
          <h1 className="text-xl sm:text-2xl font-bold text-[#800000] dark:text-[#FF6B6B] tracking-tight">
            {activeBoardMeta.title}
          </h1>
          <p className="text-xs sm:text-sm text-[#5B4035] dark:text-[#969896] max-w-xl mx-auto">
            {activeBoardMeta.description}
          </p>

          {/* Primary Actions: [Start a New Thread] & [Fabric Scanner] */}
          <div className="pt-2 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() =>
                setActivePanel((prev) =>
                  prev === "new-thread" ? "none" : "new-thread"
                )
              }
              aria-expanded={activePanel === "new-thread"}
              className="min-h-[42px] px-4 py-2 text-xs sm:text-sm font-semibold bg-[#F0E0D6] dark:bg-[#282A2E] border border-[#800000] dark:border-[#FF6B6B] text-[#800000] dark:text-[#FF6B6B] hover:bg-[#E9D2C4] dark:hover:bg-[#32353B] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>[Start a New Thread]</span>
            </button>

            <button
              type="button"
              onClick={() =>
                setActivePanel((prev) =>
                  prev === "fabric-scanner" ? "none" : "fabric-scanner"
                )
              }
              aria-expanded={activePanel === "fabric-scanner"}
              className="min-h-[42px] px-4 py-2 text-xs sm:text-sm font-semibold bg-[#117743] hover:bg-[#0E6338] dark:bg-[#2F8F5B] dark:hover:bg-[#267A4D] text-white inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Scissors className="w-4 h-4" />
              <span>[Fabric Scanner]</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Content Container */}
      <main className="flex-1 w-full max-w-5xl mx-auto px-3 sm:px-6 py-4 sm:py-6">
        {activePanel === "new-thread" && (
          <NewThreadForm
            defaultBoard={defaultComposeBoard}
            onCreateThread={handleCreateThread}
            onClose={() => setActivePanel("none")}
          />
        )}

        {activePanel === "fabric-scanner" && (
          <FabricScannerPanel
            defaultBoard={defaultComposeBoard}
            onScanAndPost={handleScanAndPost}
            onClose={() => setActivePanel("none")}
          />
        )}

        {/* Context strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#D9BFB7] dark:border-[#373B41] text-xs font-mono-board text-[#6E5045] dark:text-[#969896]">
          <div className="flex items-center gap-2">
            {focusedThreadId !== null ? (
              <>
                <button
                  type="button"
                  onClick={() => setFocusedThreadId(null)}
                  className="text-[#800000] dark:text-[#81A2BE] hover:underline font-semibold"
                >
                  [Return to {activeBoard === "all" ? "All Boards" : `/${activeBoard}/`}]
                </button>
                <span>·</span>
                <span>Thread View</span>
              </>
            ) : (
              <span>
                {catalogView ? "Catalog Grid" : "Bump-Order Feed"} · {filteredThreads.length}{" "}
                {filteredThreads.length === 1 ? "Thread" : "Threads"}
              </span>
            )}
          </div>
          <span>IndexedDB Photo Storage</span>
        </div>

        {boardError && (
          <div
            role="alert"
            className="my-4 bg-[#F0E0D6] dark:bg-[#282A2E] border border-[#CC1105] dark:border-[#FF6B6B] p-3.5 text-sm text-[#CC1105] dark:text-[#FF6B6B]"
          >
            {boardError}
          </div>
        )}

        {loading ? (
          <div className="py-12 text-center text-sm font-mono-board text-[#6E5045] dark:text-[#969896]">
            Loading build logs from IndexedDB...
          </div>
        ) : catalogView ? (
          <div className="pt-4">
            <CatalogGrid
              threads={filteredThreads}
              onSelectThread={handleSelectCatalogThread}
            />
          </div>
        ) : filteredThreads.length === 0 ? (
          <div className="my-6 border border-[#D9BFB7] dark:border-[#373B41] bg-[#F0E0D6] dark:bg-[#282A2E] p-8 text-center text-sm text-[#6E5045] dark:text-[#969896]">
            No threads on {activeBoardMeta.slug} yet. Click{" "}
            <button
              type="button"
              onClick={() => setActivePanel("new-thread")}
              className="font-semibold text-[#800000] dark:text-[#FF6B6B] underline"
            >
              [Start a New Thread]
            </button>{" "}
            or use{" "}
            <button
              type="button"
              onClick={() => setActivePanel("fabric-scanner")}
              className="font-semibold text-[#117743] dark:text-[#5FD38D] underline"
            >
              [Fabric Scanner]
            </button>{" "}
            to log your first build.
          </div>
        ) : (
          <div>
            {filteredThreads.map((thread) => (
              <ThreadCard
                key={thread.id}
                thread={thread}
                isFocusedView={focusedThreadId === thread.id}
                onFocusThread={setFocusedThreadId}
                onAddReply={handleAddReply}
                onAskAiMod={handleAskAiMod}
                onDeleteThread={handleDeleteThread}
                aiAnalyzingPostNo={aiAnalyzingPostNo}
                aiError={aiErrorByThread[thread.id]}
              />
            ))}
          </div>
        )}
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-[#D9BFB7] dark:border-[#373B41] px-4 py-4 text-center text-xs font-mono-board text-[#6E5045] dark:text-[#969896]">
        StitchBoard — {DEFAULT_SIGNATURE} · Local Canvas-compressed IndexedDB build archive · AI Tailor !!craft
      </footer>
    </div>
  );
}
