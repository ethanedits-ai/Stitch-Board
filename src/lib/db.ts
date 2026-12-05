import { AiTailorAnalysis, BoardId, ReplyPost, StoredImage, ThreadPost } from "../types";

const DB_NAME = "stitchboard_db";
const DB_VERSION = 1;
const THREADS_STORE = "threads";
const META_STORE = "meta";

interface MetaRecord {
  key: "state";
  nextPostNumber: number;
  seeded: boolean;
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(THREADS_STORE)) {
        const store = db.createObjectStore(THREADS_STORE, { keyPath: "id" });
        store.createIndex("bumpedAt", "bumpedAt", { unique: false });
        store.createIndex("board", "board", { unique: false });
      }
      if (!db.objectStoreNames.contains(META_STORE)) {
        db.createObjectStore(META_STORE, { keyPath: "key" });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Failed to open IndexedDB."));
  });
}

function createStarterThreads(now: number): { threads: ThreadPost[]; nextPostNumber: number } {
  const hour = 3600 * 1000;

  const threads: ThreadPost[] = [
    {
      id: 1,
      postNo: 1,
      board: "pillows",
      subject: "Summer '88 Heavyweight Tee Pillow + Paracord Piping",
      author: "Ethan's Edits",
      body: `Turned a thrifted 1988 festival tee (thick boxy cotton jersey, slight collar blowout) into an 18x18" bench pillow.\n\nRan 4mm olive paracord piping around the perimeter and mounted matte black dual-spring cord locks at the top two corners. Backed the jersey graphic with lightweight woven fusible interfacing so the screenprint wouldn't warp under presser foot tension.`,
      createdAt: now - 14 * hour,
      bumpedAt: now - 1 * hour,
      image: {
        staticUrl: "/src/assets/images/pillow_upcycle_build_1795145606438.jpg",
        filename: "summer88_pillow_piping.jpg",
        width: 1200,
        height: 900,
        sizeBytes: 248000,
      },
      replies: [
        {
          postNo: 5,
          author: "Ethan's Edits",
          body: `>>0001\nAdded an invisible zipper along the bottom edge tucked right inside the olive piping seam allowance. Zero sag on the corners after stuffing with a 20" down insert.`,
          targetPostNo: 1,
          createdAt: now - 1 * hour,
        },
      ],
    },
    {
      id: 2,
      postNo: 2,
      board: "gear",
      subject: "500D Cordura Crossbody Sling — AquaGuard Zip & Binding",
      author: "Ethan's Edits",
      body: `Drafting a compact 2.5L daily carry sling out of 500D black Cordura. Using #5 YKK AquaGuard reverse-coil zip on the front stash pocket and coyote 1" grosgrain to bind the internal seams.\n\nTrying to figure out clean shock-cord toggle routing along the bottom compression wings before I close the gusset on the Juki.`,
      createdAt: now - 11 * hour,
      bumpedAt: now - 2.5 * hour,
      image: {
        staticUrl: "/src/assets/images/gear_sling_cordura_1795145607223.jpg",
        filename: "cordura_sling_wip.jpg",
        width: 1200,
        height: 900,
        sizeBytes: 214000,
      },
      replies: [],
    },
    {
      id: 3,
      postNo: 3,
      board: "apparel",
      subject: "Waxed Canvas Chore Coat + Ripstop Modular Chest Pocket",
      author: "Ethan's Edits",
      body: `Donor jacket is a beat-up 12oz olive waxed canvas chore coat. Drafted a bellowed chest pocket from charcoal ripstop nylon with a 1" webbing daisy chain and high-vis orange pull tab with a #0 brass grommet.\n\nStitched with Tex 70 bonded nylon in safety orange. Used 42-stitch zig-zag bar-tacks at the upper pocket corners so pens and calipers won't tear the canvas.`,
      createdAt: now - 8 * hour,
      bumpedAt: now - 4 * hour,
      image: {
        staticUrl: "/src/assets/images/apparel_jacket_mod_1795145606738.jpg",
        filename: "waxed_canvas_pocket_mod.jpg",
        width: 1200,
        height: 900,
        sizeBytes: 268000,
      },
      replies: [],
    },
    {
      id: 4,
      postNo: 4,
      board: "mods",
      subject: "Polar Fleece Pullover Collar Swap + Velcro Patch Panel",
      author: "Ethan's Edits",
      body: `Swapping the stretched-out rib neck on a navy 300-weight polar fleece for a structured charcoal ripstop stand collar. Basting the collar seam with contrast red flatlock thread.\n\nAlso pinning a rubberized loop-field patch panel on the left chest — worried about needle deflection and wavy puckering on the high-pile fleece if I sew straight onto the face.`,
      createdAt: now - 6 * hour,
      bumpedAt: now - 6 * hour,
      image: {
        staticUrl: "/src/assets/images/mods_fleece_gusset_1795145606538.jpg",
        filename: "fleece_collar_patch_pin.jpg",
        width: 1200,
        height: 900,
        sizeBytes: 282000,
      },
      replies: [],
    },
  ];

  return { threads, nextPostNumber: 6 };
}

export async function initAndGetThreads(): Promise<ThreadPost[]> {
  const db = await openDatabase();

  return new Promise((resolve, reject) => {
    const tx = db.transaction([THREADS_STORE, META_STORE], "readwrite");
    const threadStore = tx.objectStore(THREADS_STORE);
    const metaStore = tx.objectStore(META_STORE);

    const metaReq = metaStore.get("state");
    metaReq.onsuccess = () => {
      const meta = metaReq.result as MetaRecord | undefined;
      const allReq = threadStore.getAll();

      allReq.onsuccess = () => {
        const existing = (allReq.result as ThreadPost[]) ?? [];
        if (!meta?.seeded && existing.length === 0) {
          const { threads, nextPostNumber } = createStarterThreads(Date.now());
          for (const t of threads) {
            threadStore.put(t);
          }
          metaStore.put({
            key: "state",
            nextPostNumber,
            seeded: true,
          } satisfies MetaRecord);
          resolve([...threads].sort((a, b) => b.bumpedAt - a.bumpedAt));
          return;
        }
        resolve([...existing].sort((a, b) => b.bumpedAt - a.bumpedAt));
      };

      allReq.onerror = () => reject(allReq.error ?? new Error("Failed to read threads."));
    };

    metaReq.onerror = () => reject(metaReq.error ?? new Error("Failed to read metadata."));
  });
}

export interface CreateThreadInput {
  board: BoardId;
  subject: string;
  body: string;
  author?: string;
  image?: StoredImage;
}

export async function createThread(input: CreateThreadInput): Promise<ThreadPost> {
  const db = await openDatabase();

  return new Promise((resolve, reject) => {
    const tx = db.transaction([THREADS_STORE, META_STORE], "readwrite");
    const threadStore = tx.objectStore(THREADS_STORE);
    const metaStore = tx.objectStore(META_STORE);

    const metaReq = metaStore.get("state");
    metaReq.onsuccess = () => {
      const meta = (metaReq.result as MetaRecord | undefined) ?? {
        key: "state",
        nextPostNumber: 1,
        seeded: true,
      };

      const postNo = meta.nextPostNumber;
      const now = Date.now();

      const newThread: ThreadPost = {
        id: postNo,
        postNo,
        board: input.board,
        subject: input.subject.trim() || "Untitled Build Log",
        author: input.author?.trim() || "Ethan's Edits",
        body: input.body.trim(),
        createdAt: now,
        bumpedAt: now,
        image: input.image,
        replies: [],
      };

      threadStore.put(newThread);
      metaStore.put({
        key: "state",
        nextPostNumber: postNo + 1,
        seeded: true,
      } satisfies MetaRecord);

      tx.oncomplete = () => resolve(newThread);
      tx.onerror = () => reject(tx.error ?? new Error("Failed to save new thread."));
    };

    metaReq.onerror = () => reject(metaReq.error ?? new Error("Failed to allocate post number."));
  });
}

export interface AddReplyInput {
  author?: string;
  tripcode?: string;
  isAi?: boolean;
  body?: string;
  aiAnalysis?: AiTailorAnalysis;
  targetPostNo?: number;
  image?: StoredImage;
}

export async function addReplyToThread(
  threadId: number,
  input: AddReplyInput
): Promise<ThreadPost> {
  const db = await openDatabase();

  return new Promise((resolve, reject) => {
    const tx = db.transaction([THREADS_STORE, META_STORE], "readwrite");
    const threadStore = tx.objectStore(THREADS_STORE);
    const metaStore = tx.objectStore(META_STORE);

    const threadReq = threadStore.get(threadId);
    const metaReq = metaStore.get("state");

    let threadData: ThreadPost | undefined;
    let metaData: MetaRecord | undefined;

    const tryCommit = () => {
      if (threadData === undefined || metaData === undefined) return;
      const postNo = metaData.nextPostNumber;
      const now = Date.now();

      const reply: ReplyPost = {
        postNo,
        author: input.author?.trim() || "Ethan's Edits",
        tripcode: input.tripcode,
        isAi: input.isAi,
        body: input.body?.trim(),
        aiAnalysis: input.aiAnalysis,
        targetPostNo: input.targetPostNo,
        createdAt: now,
        image: input.image,
      };

      const updatedThread: ThreadPost = {
        ...threadData,
        bumpedAt: now,
        replies: [...threadData.replies, reply],
      };

      threadStore.put(updatedThread);
      metaStore.put({
        key: "state",
        nextPostNumber: postNo + 1,
        seeded: true,
      } satisfies MetaRecord);

      tx.oncomplete = () => resolve(updatedThread);
      tx.onerror = () => reject(tx.error ?? new Error("Failed to post reply."));
    };

    threadReq.onsuccess = () => {
      if (!threadReq.result) {
        reject(new Error(`Thread No. ${threadId} was not found.`));
        return;
      }
      threadData = threadReq.result as ThreadPost;
      tryCommit();
    };

    metaReq.onsuccess = () => {
      metaData = (metaReq.result as MetaRecord | undefined) ?? {
        key: "state",
        nextPostNumber: 1,
        seeded: true,
      };
      tryCommit();
    };

    threadReq.onerror = () => reject(threadReq.error ?? new Error("Failed to read thread."));
    metaReq.onerror = () => reject(metaReq.error ?? new Error("Failed to read metadata."));
  });
}

export async function deleteThreadById(threadId: number): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction([THREADS_STORE], "readwrite");
    const store = tx.objectStore(THREADS_STORE);
    store.delete(threadId);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error("Failed to delete thread."));
  });
}
