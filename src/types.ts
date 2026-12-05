export type BoardId = "pillows" | "apparel" | "gear" | "mods";
export type BoardFilter = "all" | BoardId;

export interface BoardMeta {
  id: BoardId;
  slug: string;
  label: string;
  description: string;
}

export const BOARDS: BoardMeta[] = [
  {
    id: "pillows",
    slug: "/pillows/",
    label: "Pillows",
    description: "Graphic tee cushions, piping experiments, & loft mods",
  },
  {
    id: "apparel",
    slug: "/apparel/",
    label: "Apparel",
    description: "Jackets, denim, paneling, & tailored garment edits",
  },
  {
    id: "gear",
    slug: "/gear/",
    label: "Gear",
    description: "MYOG slings, Cordura pouches, webbing & hardware",
  },
  {
    id: "mods",
    slug: "/mods/",
    label: "Mods",
    description: "Fleece gussets, velcro patch panels, & repair hacks",
  },
];

export interface StoredImage {
  blob?: Blob;
  staticUrl?: string;
  filename: string;
  width: number;
  height: number;
  sizeBytes: number;
}

export interface FabricAssessment {
  fabricType: string;
  stretchAndWeight: string;
  frayRisk: string;
  recommendedStitchAndNeedle: string;
}

export interface BuildConcept {
  title: string;
  difficulty: string;
  concept: string;
  seamStrategy: string;
}

export interface HardwareAndPlacement {
  pipingAndSeams: string;
  hardwareMounting: string;
}

export interface AiTailorAnalysis {
  fabricAssessment: FabricAssessment;
  buildConcepts: BuildConcept[];
  hardwareAndPlacement: HardwareAndPlacement;
  tailorSignoff: string;
}

export interface ReplyPost {
  postNo: number;
  author: string;
  tripcode?: string;
  isAi?: boolean;
  body?: string;
  aiAnalysis?: AiTailorAnalysis;
  targetPostNo?: number;
  createdAt: number;
  image?: StoredImage;
}

export interface ThreadPost {
  id: number;
  postNo: number;
  board: BoardId;
  subject: string;
  author: string;
  body: string;
  createdAt: number;
  bumpedAt: number;
  image?: StoredImage;
  replies: ReplyPost[];
}
