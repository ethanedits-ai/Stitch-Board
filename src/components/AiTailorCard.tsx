import { Scissors } from "lucide-react";
import { ReplyPost } from "../types";
import { formatBoardTimestamp, formatPostNumber } from "../lib/imageUtils";

interface AiTailorCardProps {
  reply: ReplyPost;
}

export function AiTailorCard({ reply }: AiTailorCardProps) {
  const analysis = reply.aiAnalysis;
  if (!analysis) return null;

  return (
    <article
      id={`p${reply.postNo}`}
      className="bg-[#F0E0D6] dark:bg-[#282A2E] border border-[#C9A896] dark:border-[#49505C] px-3.5 py-3 sm:px-4 sm:py-3.5 text-sm leading-relaxed"
    >
      {/* Post Header */}
      <header className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs sm:text-[13px] pb-2 mb-2.5 border-b border-[#D9BFB7] dark:border-[#373B41]">
        <span className="inline-flex items-center gap-1 font-bold text-[#117743] dark:text-[#5FD38D]">
          <Scissors className="w-3.5 h-3.5 shrink-0" />
          <span>{reply.author}</span>
        </span>
        <span className="font-mono-board font-semibold text-[#117743] dark:text-[#5FD38D]">
          {reply.tripcode ?? "!!craft"}
        </span>
        {reply.targetPostNo && (
          <span className="font-mono-board text-[#800000] dark:text-[#DE935F]">
            &gt;&gt;{formatPostNumber(reply.targetPostNo)}
          </span>
        )}
        <span className="font-mono-board text-[#6E5045] dark:text-[#969896]">
          {formatBoardTimestamp(reply.createdAt)}
        </span>
        <span className="font-mono-board text-[#2A150E] dark:text-[#E0E2E6] ml-auto">
          No. {formatPostNumber(reply.postNo)}
        </span>
      </header>

      <div className="space-y-3.5">
        {/* 1. Fabric & Stretch Assessment */}
        <section>
          <h4 className="text-xs font-semibold text-[#CC1105] dark:text-[#FF6B6B] mb-1.5">
            01. Fabric &amp; Stretch Assessment
          </h4>
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5 text-[13px] bg-[#FAF0E8] dark:bg-[#1D1F21] border border-[#E2C8B8] dark:border-[#373B41] p-2.5">
            <div>
              <dt className="text-[11px] font-semibold text-[#6E5045] dark:text-[#969896]">
                Material &amp; Weave
              </dt>
              <dd className="text-[#2A150E] dark:text-[#E0E2E6]">
                {analysis.fabricAssessment.fabricType}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-semibold text-[#6E5045] dark:text-[#969896]">
                Stretch &amp; Weight
              </dt>
              <dd className="text-[#2A150E] dark:text-[#E0E2E6]">
                {analysis.fabricAssessment.stretchAndWeight}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-semibold text-[#6E5045] dark:text-[#969896]">
                Fray Risk &amp; Edge Finish
              </dt>
              <dd className="text-[#2A150E] dark:text-[#E0E2E6]">
                {analysis.fabricAssessment.frayRisk}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-semibold text-[#6E5045] dark:text-[#969896]">
                Needle, Thread &amp; Stitch
              </dt>
              <dd className="text-[#2A150E] dark:text-[#E0E2E6]">
                {analysis.fabricAssessment.recommendedStitchAndNeedle}
              </dd>
            </div>
          </dl>
        </section>

        {/* 2. 3 Custom Build / Edit Concepts */}
        <section>
          <h4 className="text-xs font-semibold text-[#CC1105] dark:text-[#FF6B6B] mb-1.5">
            02. Custom Build &amp; Edit Concepts
          </h4>
          <ol className="space-y-2">
            {analysis.buildConcepts.map((concept, idx) => (
              <li
                key={idx}
                className="bg-[#FAF0E8] dark:bg-[#1D1F21] border border-[#E2C8B8] dark:border-[#373B41] p-2.5 text-[13px]"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2 mb-1">
                  <span className="font-semibold text-[#2A150E] dark:text-[#E0E2E6]">
                    {idx + 1}. {concept.title}
                  </span>
                  <span className="text-[11px] font-mono-board text-[#117743] dark:text-[#5FD38D]">
                    {concept.difficulty}
                  </span>
                </div>
                <p className="text-[#2A150E] dark:text-[#D4D7DD] mb-1">
                  {concept.concept}
                </p>
                <p className="text-xs text-[#6E5045] dark:text-[#969896]">
                  <span className="font-semibold text-[#2A150E] dark:text-[#E0E2E6]">
                    Seam strategy:
                  </span>{" "}
                  {concept.seamStrategy}
                </p>
              </li>
            ))}
          </ol>
        </section>

        {/* 3. Hardware, Piping & Patch Placement */}
        <section>
          <h4 className="text-xs font-semibold text-[#CC1105] dark:text-[#FF6B6B] mb-1.5">
            03. Hardware, Piping &amp; Patch Placement
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[13px] bg-[#FAF0E8] dark:bg-[#1D1F21] border border-[#E2C8B8] dark:border-[#373B41] p-2.5">
            <div>
              <div className="text-[11px] font-semibold text-[#6E5045] dark:text-[#969896] mb-0.5">
                Piping &amp; Seam Bulk
              </div>
              <p className="text-[#2A150E] dark:text-[#E0E2E6]">
                {analysis.hardwareAndPlacement.pipingAndSeams}
              </p>
            </div>
            <div>
              <div className="text-[11px] font-semibold text-[#6E5045] dark:text-[#969896] mb-0.5">
                Toggles, Cords &amp; Patch Mounting
              </div>
              <p className="text-[#2A150E] dark:text-[#E0E2E6]">
                {analysis.hardwareAndPlacement.hardwareMounting}
              </p>
            </div>
          </div>
        </section>

        {/* Signoff */}
        {analysis.tailorSignoff && (
          <p className="text-xs text-[#5B4035] dark:text-[#B5B8BE] pt-1 border-t border-[#E2C8B8] dark:border-[#373B41]">
            <span className="font-semibold text-[#117743] dark:text-[#5FD38D]">
              Bench note:
            </span>{" "}
            {analysis.tailorSignoff}
          </p>
        )}
      </div>
    </article>
  );
}
