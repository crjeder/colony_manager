// All balance constants and level data (LEVELS.md). Rules live in sim.js.

export const SPECIES = {
  fly: {
    key: "fly", name: "fly", plural: "flies", cohort: true, cap: 150, perRack: 4, box: 40, boxName: "bottle", rack: 100,
    catalog: 0.6, ship: 20, shipDays: 2, surplus: 0, sale: 0.3, base: 100, loci: ["S"],
  },
  mouse: {
    key: "mouse", name: "mouse", plural: "mice", loci: ["C", "K"], gest: 20, wean: 21, mature: 42, litter: [5, 9],
    cap: 5, soft: 7, perRack: 8, box: 60, boxName: "cage", rack: 400, run: 0.3, catalog: 25, ship: 0, shipDays: 5,
    test: 20, surplus: 5, sale: 12, medicine: 15, base: 400, culls: 5,
  },
  rat: {
    key: "rat", name: "rat", plural: "rats", loci: ["H", "D", "K"], gest: 22, wean: 21, mature: 56, litter: [6, 12],
    cap: 3, soft: 4, perRack: 6, box: 90, boxName: "cage", rack: 600, run: 0.8, catalog: 40, ship: 0, shipDays: 5,
    test: 30, surplus: 10, sale: 20, medicine: 30, base: 800, culls: 3,
  },
};

// One letter per gene, capital = dominant. rec = what the recessive phenotype is called.
export const LOCI = {
  S: { rec: "sepia", dom: "red-eyed", real: "se" },
  C: { rec: "albino", dom: "agouti", real: "Tyr" },
  K: { rec: "wobbly", dom: "steady", real: "none (fictional)", defect: true },
  H: { rec: "hooded", dom: "self", real: "h" },
  D: { rec: "docile", dom: "lively", real: "none (fictional)" },
};

export const PRICE = {
  room: 1000, wage: 20, catalog: 120, market: 600, db: 200, tags: 300, enrich: 40, freezer: 800, sequencer: 1000,
  defenders: 300, coffee: 10, file: 100, fine: 300, medium: 5,
};
export const MEDIUM_DAYS = 10;
export const FOOD_DAYS = 3;
export const RACKS_PER_ROOM = 6;
export const MAX_ROOMS = 3;

export const RISK = {
  Low: { p: 0.9, stress: 10, health: 0, death: 0, rf: 1, rt: 1 },
  Medium: { p: 0.75, stress: 25, health: -10, death: 0.02, rf: 1.5, rt: 2 },
  High: { p: 0.55, stress: 45, health: -25, death: 0.08, rf: 2.5, rt: 3 },
};

export const RULES = [
  { id: "R1", name: "Food and water", text: "No cage or bottle empty at inspection, or for more than 1 day since the last one." },
  { id: "R2", name: "Cleanliness", text: "Every cage cleanliness 30 or more." },
  { id: "R3", name: "Density", text: "No cage above its adult capacity." },
  { id: "R4", name: "Defects and culls", text: "At most 1 litter with a defect phenotype, at most 5 culls (mice) or 3 (rats) per level." },
  { id: "R5", name: "Enrichment and stress", text: "Every mammal cage has an enrichment kit. No animal above stress 70 for more than 3 days." },
  { id: "R6", name: "Male rivalry", text: "No cage with two mature males for more than 3 days." },
  { id: "R7", name: "Ethics paperwork", text: "Every own-run experiment filed (1 day, $100 each)." },
];

const exp = (id, name, tier, c, risk, n, days, mode) => ({ id, name, tier, c, risk, n, days, mode });
const known = (v) => v; // readability in stock tables: a number means genotype known by papers
const HALF = [0.5, 0.5, 0], PED = [1 / 3, 2 / 3, 0];

// stock: fly bottles {box, fl:[mSS,mSs,mss,fSS,fSs,fss]}; mammals {box, sex, g:{locus:recessive allele count}, prior:{locus:[pAA,pAa,paa]}}
// catalog g: number = known genotype, array = genotype drawn from the distribution and shown as that prior
export const LEVELS = [
  {
    id: 0, name: "Intro", species: "fly", funds: 250, racks: [{ boxes: 1 }], keeper: null, mailEvery: 0,
    stock: [{ box: 0, fl: [4, 0, 0, 8, 0, 0] }], goals: [], exps: [], contracts: [], events: [], catalog: [],
    memo: "Welcome aboard, Keeper. Your application was accepted, against advice. Look at the goal board, answer your mail, look at the bottle (right click), then feed it (left click).",
  },
  {
    id: 1, name: "Fruit flies", species: "fly", funds: 250, racks: [{ boxes: 1 }], keeper: null, mailEvery: 8,
    stock: [{ box: 0, fl: [4, 0, 0, 8, 0, 0] }],
    goals: [
      { id: "G1.1", name: "100 flies", count: 100, window: 24, payout: 300, trust: 5 },
      { id: "G1.2", name: "100 more flies, any source", any: true, count: 100, window: 4, payout: 200, trust: 5 },
      { id: "G1.3", name: "500 flies", count: 500, window: 24, payout: 900, trust: 5 },
      { id: "G1.4", name: "40 sepia-eyed flies", pheno: { S: 2 }, count: 40, window: 24, payout: 400, trust: 5,
        ship: { fl: [0, 6, 0, 0, 6, 0], name: "line SE-1", text: "12 flies, sepia carriers by papers. Do not mix them with wild type." } },
    ],
    exps: [
      exp("E1.1", "Climbing Vigour Assay", 1, 1, "Low", 50, 2, "scaled"),
      exp("E1.2", "Anaesthesia Recovery Study", 1, 2, "Low", 80, 3, "scaled"),
      exp("E1.3", "Starvation Endurance Trial", 2, 3, "Medium", 100, 4, "all"),
    ],
    contracts: [
      { id: "H1.1", name: "Wild-type flies", n: 40, fee: 30, pheno: { S: 0 } },
      { id: "H1.2", name: "Sepia-eyed flies", n: 60, fee: 60, pheno: { S: 2 }, during: "G1.4" },
    ],
    events: [{ day: 14, kind: "block", days: 3 }],
    firstOrderDelay: 1,
    catalog: [{ id: "wild", name: "Wild-type flies" }],
    memo: "Promotion track. Four goals on the board, all for flies. You still do the chores by hand.",
  },
  {
    id: 2, name: "Mice, the Nursery", species: "mouse", funds: 800, racks: [{ boxes: 4 }], keeper: 0, mailEvery: 8,
    stock: [
      { box: 0, sex: "m", g: { C: 2 } }, { box: 1, sex: "m", g: { C: 2 } },
      { box: 2, sex: "m", g: { C: 0 }, prior: { C: HALF } }, { box: 3, sex: "m", g: { C: 1 }, prior: { C: HALF } },
      { box: 2, sex: "f", g: { C: 0 }, prior: { C: HALF } }, { box: 2, sex: "f", g: { C: 1 }, prior: { C: HALF } },
      { box: 2, sex: "f", g: { C: 0 }, prior: { C: HALF } }, { box: 3, sex: "f", g: { C: 1 }, prior: { C: HALF } },
      { box: 3, sex: "f", g: { C: 0 }, prior: { C: HALF } }, { box: 3, sex: "f", g: { C: 1 }, prior: { C: HALF } },
    ],
    goals: [{ id: "G2.1", name: "6 albino mice", pheno: { C: 2 }, count: 6, window: 74, payout: 1500, trust: 8 }],
    exps: [
      exp("E2.1", "Open-Field Wellbeing Screen", 1, 1, "Low", 6, 1, "scaled"),
      exp("E2.2", "Glucose Tolerance Panel", 1, 2, "Low", 8, 2, "scaled"),
      exp("E2.3", "Aquatic Cognition Trial", 2, 3, "Medium", 8, 5, "all"),
    ],
    contracts: [
      { id: "H2.1", name: "Wild-type adult mice", n: 4, fee: 120, pheno: { C: 0 }, adult: true },
      { id: "H2.2", name: "Albino pups", n: 4, fee: 240, pheno: { C: 2 }, pup: true },
    ],
    inspection: { day: 50, kind: "practice" },
    events: [{ day: 30, kind: "sick", days: 1 }],
    catalog: [{ id: "albino", name: "Albino mouse (cc)", g: { C: 2 } }, { id: "wild", name: "Wild-type mouse", g: { C: HALF } }],
    memo: "You are Colony Manager now. A keeper is assigned to Animal room 1 on probation (no wage). Mice are individuals: open a cage to see them.",
  },
  {
    id: 3, name: "Mice, hidden carriers", species: "mouse", funds: 3500, racks: [{ boxes: 4 }], keeper: 20, mailEvery: 6,
    stock: [
      { box: 0, sex: "m", g: { C: 0 }, prior: { C: HALF } }, { box: 1, sex: "m", g: { C: 1 }, prior: { C: HALF } },
      { box: 2, sex: "m", g: { C: 0 }, prior: { C: HALF } }, { box: 3, sex: "m", g: { C: 1 }, prior: { C: HALF } },
      ...[0, 0, 1, 1, 2, 2, 3, 3].map((box, i) => ({ box, sex: "f", g: { C: i % 2 ? 0 : 1 }, prior: { C: HALF } })),
    ],
    goals: [{ id: "G3.1", name: "10 albino mice", pheno: { C: 2 }, count: 10, window: 103, payout: 3000, trust: 6 }],
    exps: [
      exp("E3.1", "Novel Object Test", 1, 1, "Low", 10, 1, "scaled"),
      exp("E3.2", "Metabolic Cage Panel", 1, 2, "Low", 12, 2, "scaled"),
      exp("E3.3", "Aquatic Cognition Trial", 2, 3, "Medium", 8, 5, "all"),
      exp("E3.4", "Tumour Response Pilot", 3, 4, "High", 10, 21, "all"),
    ],
    contracts: [
      { id: "H3.1", name: "Wild-type adult mice", n: 8, fee: 120, pheno: { C: 0 }, adult: true },
      { id: "H3.2", name: "Albino pups", n: 6, fee: 240, pheno: { C: 2 }, pup: true },
    ],
    inspection: { day: 70 },
    events: [{ day: 30, kind: "couple", pay: 200, fee: 10 }, { day: 45, kind: "sick", days: 2 }],
    catalog: [{ id: "albino", name: "Albino mouse (cc)", g: { C: 2 } }, { id: "wild", name: "Wild-type mouse", g: { C: HALF } }],
    memo: "12 wild-type mice. Records say half carry albino. No tester provided. The keeper now draws a wage.",
  },
  {
    id: 4, name: "Mice, wobbly carriers", species: "mouse", funds: 3500, racks: [{ boxes: 4 }], keeper: 20, mailEvery: 6, randomEvery: 15,
    stock: [
      { box: 0, sex: "m", g: { K: 0 }, prior: { K: PED } }, { box: 1, sex: "m", g: { K: 1 }, prior: { K: PED } },
      { box: 0, sex: "f", g: { K: 1 }, prior: { K: PED } }, { box: 0, sex: "f", g: { K: 1 }, prior: { K: PED } },
      { box: 1, sex: "f", g: { K: 0 }, prior: { K: PED } }, { box: 1, sex: "f", g: { K: 1 }, prior: { K: PED } },
    ],
    goals: [{ id: "G4.1", name: "20 known non-carriers (KK)", known: { K: 0 }, count: 20, window: 98, payout: 3600, trust: 6 }],
    exps: [
      exp("E4.1", "Temperament Index", 1, 2, "Low", 12, 2, "scaled"),
      exp("E4.2", "Sleep Reallocation Study", 2, 3, "Medium", 10, 14, "scaled"),
      exp("E4.3", "Tumour Response Pilot II", 3, 5, "High", 10, 28, "all"),
    ],
    contracts: [
      { id: "H4.1", name: "Carrier mice (known Kk)", n: 6, fee: 120, known: { K: 1 } },
      { id: "H4.2", name: "Wobbly pups (kk)", n: 4, fee: 240, pheno: { K: 2 }, pup: true, wobbly: true },
    ],
    inspection: { day: 75 },
    events: [{ day: 50, kind: "botched", n: 6 }],
    catalog: [{ id: "albino", name: "Albino mouse (cc)", g: { C: 2, K: HALF } }, { id: "wild", name: "Wild-type mouse", g: { K: HALF } }],
    memo: "Line DK-2: six siblings from a carrier x carrier pair. Each is 1/3 KK, 2/3 Kk by pedigree. Wobbly pups are defect litters (R4).",
  },
  {
    id: 5, name: "Rats, two loci", species: "rat", funds: 4500, racks: [{ boxes: 6, enrich: false }], keeper: 20, mailEvery: 5, randomEvery: 12,
    stock: [0, 1, 2, 3, 4, 5].flatMap((box) => ["m", "f", "f"].map((sex) => ({ box, sex, g: { H: known(1), D: known(1) } }))),
    goals: [
      { id: "G5.1", name: "20 hooded rats", pheno: { H: 2 }, count: 20, window: 59, payout: 4000, trust: 4 },
      { id: "G5.2", name: "8 hooded and docile rats", pheno: { H: 2, D: 2 }, count: 8, window: 30, payout: 5000, trust: 6 },
    ],
    exps: [
      exp("E5.1", "Elevated Plus Maze", 1, 2, "Low", 12, 2, "scaled"),
      exp("E5.2", "Social Isolation Study", 2, 3, "Medium", 12, 14, "scaled"),
      exp("E5.3", "Implant Feasibility Pilot", 3, 4, "High", 10, 21, "all"),
    ],
    contracts: [
      { id: "H5.1", name: "F1 wild-type rats", n: 8, fee: 240, pheno: { H: 0 }, adult: true },
      { id: "H5.2", name: "Hooded rats", n: 6, fee: 480, pheno: { H: 2 } },
    ],
    inspection: { from: 45, to: 60 },
    events: [{ day: 30, kind: "construction", days: 5 }, { day: 50, kind: "disease" }],
    catalog: [{ id: "wild", name: "Wild-type rat", g: { H: HALF, D: HALF } }, { id: "hooded", name: "Hooded rat (hh)", g: { H: 2, D: HALF } }],
    memo: "Rats. 18 F1, HhDd by papers. Two loci now: 9:3:3:1. Reserve the right pups before the courier comes.",
  },
  {
    id: 6, name: "Rats, Verified line RX-7", species: "rat", funds: 5000, racks: [{ boxes: 3, enrich: true }], keeper: 20, mailEvery: 5, randomEvery: 10,
    stock: [
      { box: 0, sex: "m", g: { H: 2, D: 2 } }, { box: 1, sex: "m", g: { H: 1, D: 1 } }, { box: 2, sex: "m", g: { H: 1, D: 1 } },
      { box: 0, sex: "f", g: { H: 2, D: 1 }, prior: { D: PED } }, { box: 1, sex: "f", g: { H: 2, D: 1 }, prior: { D: PED } },
      { box: 2, sex: "f", g: { H: 2, D: 0 }, prior: { D: PED } },
      { box: 0, sex: "f", g: { H: 1, D: 2 }, prior: { H: PED } }, { box: 1, sex: "f", g: { H: 1, D: 2 }, prior: { H: PED } },
      { box: 2, sex: "f", g: { H: 0, D: 2 }, prior: { H: PED } },
    ],
    goals: [{ id: "G6.1", name: "Verified line RX-7 (hh dd), 10 breeders", line: "verified", pheno: { H: 2, D: 2 }, count: 10, window: 85, payout: 9000, trust: 8 }],
    exps: [
      exp("E6.1", "Behavioural Phenotyping Battery", 1, 2, "Low", 12, 3, "scaled"),
      exp("E6.2", "Chronic Stress Paradigm", 2, 4, "Medium", 12, 21, "scaled"),
      exp("E6.3", "Long-Term Toxicology Pilot", 3, 5, "High", 12, 28, "all"),
    ],
    contracts: [
      { id: "H6.1", name: "Wild-type rats", n: 8, fee: 240, pheno: { H: 0 } },
      { id: "H6.2", name: "Hooded rats", n: 6, fee: 480, pheno: { H: 2 } },
    ],
    inspection: { from: 45, to: 65 },
    events: [{ day: 30, kind: "couple", pay: 400, fee: 20, rx: true }, { day: 40, kind: "flood" }],
    catalog: [{ id: "wild", name: "Wild-type rat", g: { H: HALF, D: HALF } }, { id: "hooded", name: "Hooded rat (hh)", g: { H: 2, D: HALF } }],
    memo: "Build line RX-7: 10 weaned hh dd rats, at least 5 of each sex. They are inspected in place and stay with you.",
  },
  {
    id: 7, name: "Rats, the audit", species: "rat", funds: 3500, racks: [{ boxes: 4, enrich: true }], keeper: 20, mailEvery: 5, randomEvery: 10,
    stock: [
      { box: 0, sex: "m", g: { H: 2, D: 2, K: 1 }, prior: { K: [2 / 3, 1 / 3, 0] }, line: true, carrier: "m" },
      { box: 1, sex: "m", g: { H: 2, D: 2 }, prior: { K: [2 / 3, 1 / 3, 0] }, line: true },
      ...[0, 0, 1, 1].map((box) => ({ box, sex: "f", g: { H: 2, D: 2 }, prior: { K: [2 / 3, 1 / 3, 0] }, line: true, carrier: "f?" })),
      ...[2, 2, 2, 3, 3, 3].map((box) => ({ box, sex: "f", g: {} })),
    ],
    goals: [
      { id: "G7.1", name: "Proven line RX-7: one clean round", line: "proven", pheno: { H: 2, D: 2 }, count: 4, window: 56, payout: 5000, trust: 6 },
      { id: "G7.2", name: "40 RX-7 rats (hh dd, not wobbly)", pheno: { H: 2, D: 2 }, count: 40, window: 27, payout: 8000, trust: 8 },
    ],
    exps: [
      exp("E7.1", "Cognitive Battery", 2, 3, "Medium", 12, 14, "scaled"),
      exp("E7.2", "Executive Aptitude Pilot", 3, 5, "High", 12, 28, "all"),
    ],
    contracts: [
      { id: "H7.1", name: "Wild-type rats", n: 6, fee: 240, pheno: { H: 0 } },
      { id: "H7.2", name: "RX-7 rats", n: 6, fee: 720, pheno: { H: 2, D: 2 } },
    ],
    inspection: { day: 60, kind: "audit" },
    events: [{ day: 52, kind: "sick", days: 3 }, { day: 70, kind: "mail", text: "Great work. Hypothetically, how do you feel about humans? No reason. Warm regards, F." }],
    catalog: [{ id: "wild", name: "Wild-type rat", g: { H: HALF, D: HALF } }],
    memo: "Six certified RX-7 rats. A sister line produced wobbly pups. Prove the line: one clean round of litters. Then 40 RX-7 rats. Full audit on day 60.",
  },
];

export const GENETICS_PAGES = [
  "Page 1. Two carriers (Ss x Ss) give 1 sepia in 4. Wild type mixed in dilutes it: Ss x SS gives no sepia at all. Keep the line apart.",
  "Page 2. A recessive phenotype reveals the genotype: an albino is always cc. Cross an unknown with a known cc (a test cross): a Cc parent gives half albino pups, CC none. Every litter updates the odds.",
  "Page 3. No tester? Buy one from the Edward Creek catalog, or pay for a gene test (Lab). Testing is exact, crosses are cheap.",
  "Page 4. Defects: Kk x Kk gives 1 wobbly in 4. Pups of two known KK parents are known KK by pedigree: no test needed. Test the parents once, not every pup.",
  "Page 5. Two independent loci: HhDd x HhDd gives 9:3:3:1. Only 1 in 16 is hh dd. Reserve those before shipping.",
  "Page 6. A double recessive from hh x dd parents? Cross hh dd with carriers. Half the pups of hh dd x hh Dd are hh dd.",
  "Page 7. A true-breeding line can hide a carrier. Test before pairing so two carriers never share a cage.",
];

export const NAMES = ["Biscuit", "Admiral", "Noodle", "Pip", "Clementine", "Gary", "Duchess", "Mortimer", "Fig", "Waffles",
  "Professor", "Tofu", "Barnaby", "Pickle", "Juniper", "Dolores", "Sprout", "Basil", "Mabel", "Ruth", "Kevin", "Olive",
  "Ziggy", "Hazel", "Percy", "Muffin", "Ingrid", "Ludwig", "Peaches", "Bruno"];

export const MAILS = [
  "Dear Manager, quick sync: please align on the offsite going forward. The flies are small, I am told. Warm regards, F.",
  "Hi all, reminder that the fridge is cleaned on Fridays. Anything unlabelled becomes science. F.",
  "Team, our new mission statement is 'Breed Boldly'. Please print it and put it somewhere. F.",
  "Per my last email, I have not sent a last email. Please action this. F.",
  "Kudos to everyone who attended the wellness webinar. Attendance was mandatory and now optional. F.",
  "Quick one: can rats do spreadsheets? Asking for a project. F.",
  "Circling back on the circle-back. Let us take this offline, then online again. F.",
  "Please complete the 4-minute survey (approx. 40 minutes) on survey fatigue. F.",
  "We are pivoting to synergy. Nothing else changes. F.",
  "A gentle nudge to submit your gentle nudges by Thursday. F.",
  "The Board loved your numbers. Which numbers is not important. F.",
  "Hypothetically, could a mouse sign an NDA? Do not answer that in writing. F.",
];
