# Colony Manager - Design

Status: draft 3. This file owns the rules. LEVELS.md owns the data (balance constants, biology, levels, goals, contracts, experiments).

## Story

You start as an animal keeper at a private breeding and research facility, looking after one bottle of fruit flies. Keep them alive and productive and you are promoted to colony manager (the Funder presents a sash for "job well done"). From then on you answer to the Funder, who wants specific results by specific dates.

Tone: dark comedy. Corporate euphemisms, a funder who writes absurd e-mails, subjects with personalities. Punishment is narrated (e-mails, the Funder's judgement) and systemic (trust, inspections, stress).

Cohorts (flies) are numbered. Higher animals get an ID ("Mouse 4711"). The name tags upgrade lets you name them, which lowers their stress and makes culling and hand-overs read worse in the narration.

Species are unlocked by level. A missed goal costs funds and trust; a second miss loses the level (see Win / lose).

## Genre and references

A management sim in the structure of Theme Hospital (1997): a level is a facility with an objective list, staff to hire, rooms to equip, random emergencies, funder e-mails, memos and visiting inspectors. Presentation is late 90s point and click on fixed backdrops (see Rooms and presentation).

| Theme Hospital | Colony Manager |
|---|---|
| Reputation | Trust (0-100, tiers unlock experiments) |
| Level objectives (cure N, earn $X by date) | Funder goals {deliverable, count, window} on the goal board |
| VIP visit | Welfare inspection, announced by memo |
| Research department | Experiments (own-run or hand-over) |
| Hire doctors, nurses, janitors | Hire keepers |
| Emergencies | Events (Mad Scientist, Bureaucrat, ...) |
| PA announcer | memos from funder: deadlines, inspections and e-mais with absurd notices |
| Cash | Funds |

90s constraints we keep: fixed resolution, fixed 256-colour palette, two-button cursor, message boxes, manual save slots (no autosave), a printed-manual feel (the Welfare Handbook and the Geneticist's Handbook are in-game objects), no tutorial pop-ups beyond the funder memos.

## Characters

- Colony Manager (player). Level 1: keeper who does chores by hand. From level 2: manager who hires keepers.
- Funder: sets goals, provides funds, sends memos (important) and e-mails (never important).
- Animal Keeper: hireable staff. Feeds, waters and cleans every cage in **one animal room**. Has a wage and sick days, nothing else.
- Mad Scientist: lives in the Lab, receives hand-overs and surplus, screws up everything.
- Lazy Co-Worker: blocks racks.
- Bureaucrat: demands silly paperwork.
- Inspector: sent by the Funder; the VIP visit.
- Courier: picks up deliveries and surplus; no personality, one joke.

## Core loop (about 30 seconds)

0. Level 1 only: manual chores (feed bottles).
1. Observe: subject needs, cage space, trust, goal deadlines.
2. Assign: put subjects into cages, pick breeding groups, mark reserves.
3. Resolve: time runs, needs and stats change, offspring are born, events fire.
4. Decide: answer events, hand over or run experiments, spend funds.
5. Repeat, with rising demands.

## Time

- 1 game day = 4 seconds at speed 1. Speeds: 0 (pause), 1, 2, 4. Everything can be done while paused.
- A level is designed for 5-7 minutes at speed 1, about 70-105 game days.
- Deadlines are computed, not guessed: window = ceil(T_min x (1 + margin)).
- **T_min** is the first day (counted from the goal becoming active) by which perfect play from the level's start stock, with enough funds and no random events, meets the count with at least 90% probability. Perfect play may use any upgrade or catalog purchase the goal allows.
- The margin shrinks with the level: L1 100%, L2 80%, L3 60%, L4 45%, L5 35%, L6 25%, L7 20%.

## Pillars

Anything that does not serve one of these is cut.

- **Needs:** food and water, cleanliness, health, stress. The player does chores by hand in L1; keepers take over from L2. Neglect has visible consequences.
- **Breeding:** subjects carry genes; offspring inherit by Mendelian rules; goals demand specific phenotypes or lines. Reading the Punnett preview and deciding what to test is the core skill.
- **Oversight:** the Funder sets goals and sends welfare inspections. The welfare ruleset grows by one rule per level. Cutting corners works until it does not.
- **Experiments:** risk/reward actions that earn funds and trust but cost subject wellbeing.

## Animal stats

Set by the game: sex, age (flies only, see LEVELS.md), genotype.

Influenced by the player: food and water, cleanliness (per cage), health (0-100), stress (0-100). There is no morale stat.

- **Health** drops from hunger, dirt, disease, overbreeding and experiments. Low health stops mating, causes miscarriages and finally death.
- **Stress** rises from overcrowding, two mature males in one cage, culling or death in the cage, experiments and events. It decays every day, faster with an enrichment kit. Petting a cage (once per cage per day, by hand) lowers it. High stress stops mating and causes miscarriages.
- Flies are tracked as a cohort with one health and one stress value. Only starvation, age and experiments change them.
- Mammal age is not modelled in v1; lifespans exceed level length.
- All thresholds and rates are in LEVELS.md, Balance.

## Species and progression

- v1 ladder: fruit flies (Drosophila) -> mice -> rats. Each step has a longer generation time, higher cost per subject, fewer offspring per year, individually tracked subjects and bigger payouts.
- Post-v1: rabbits. Zebrafish are dropped. Endgame (not v1): white-collar workers, breeding partly replaced by hiring, and the Funder turns out to be an LLM testing its abilities on them.
- A run is level 0 (intro) plus 7 levels: L1 flies, L2-L4 mice, L5-L7 rats.
- Each level starts from a defined stock, funds and infrastructure. Funds, stock and upgrades do not carry over. Trust does.

## Breeding and genetics

### Loci and notation
- v1 uses up to two marker or gameplay loci per species plus an optional recessive defect locus ("wobbly"). All are autosomal with complete dominance.
- Flies: sepia eyes (recessive, real) and vestigial wings (recessive, real; vestigial flies cannot escape). Mice: albino (recessive, real) and wobbly (defect, fictional). Rats: hooded (recessive, real), docile (recessive, fictional) and wobbly.
- Gameplay effects: docile (dd) animals gain stress at half the rate. Wobbly (kk) animals have health capped at 50, cannot be delivered and count as a defect litter under R4. Sepia, vestigial, albino and hooded are goal markers.
- UI notation is one letter per gene, capital = dominant: S/s sepia, V/v vestigial, C/c albino, H/h hooded, D/d docile, K/k wobbly. The Geneticist's Handbook gives the real gene symbols (se, vg, Tyr) as flavour.
- Phenotypes are visible from birth (mammals) or emergence (flies).

### Genotype knowledge (the core skill)
- Every subject shows its phenotype. Its genotype is known or unknown.
- Known: founders with papers, recessive phenotypes (aa is the only way to look recessive), gene-tested animals, and offspring whose genotype follows with certainty from known parents (KK x KK gives known KK).
- Unknown: a dominant phenotype may be AA or Aa. The game shows the probability and where it comes from: the pedigree (offspring of Aa x Aa: 1/3 AA, 2/3 Aa) or the colony records for founders ("records say half carry albino").
- The probability updates after every litter (Bayes). Example: a wild-type female crossed with an albino male has 7 pups, none albino; the chance that she is Cc drops from 50% to under 1%.
- Punnett preview: for a chosen breeding group it shows the expected offspring classes weighted by these probabilities. For a cage with one male and several females it shows each female and the cage total.
- Tools to find out:
  - **Test cross:** cross with a known recessive. Free, but costs a generation and needs a recessive tester (provided, bought from the catalog, or bred).
  - **Gene test:** funds and 3 days per animal; the gene sequencer upgrade halves the price and takes 1 day. Available from L2. There is no gene test for flies in v1.

### Presentation ramp
- L1 shows phenotype classes and "carrier" labels from papers only, no letters. The preview reads "1 in 4 sepia".
- From L2, genotype letters, probabilities and the full Punnett grid are shown.
- The Geneticist's Handbook (Office shelf) gains one page per level, matching the genetics ladder. The PA points to the new page at level start.
- Chances are shown as an expected count plus plain words ("almost certain", "likely", "toss-up", "unlikely"), with the percentage on right click.

### Genetics ladder

| Step | Concept | Level |
|---|---|---|
| 1 | Cross of known carriers gives 3:1; keep the line apart from wild type | L1 |
| 2 | A recessive phenotype reveals the genotype; test cross with a provided tester | L2 |
| 3 | Hidden dominants with no tester: buy a tester or pay for gene tests | L3 |
| 4 | Defect carriers, genotype known from pedigree, avoiding carrier x carrier | L4 |
| 5 | Two independent loci (9:3:3:1); reserve the right offspring before shipping | L5 |
| 6 | Pick the cross that maximises a double recessive; Verified line | L6 |
| 7 | A hidden carrier inside a true-breeding line; Proven line | L7 |
| post-v1 | Sex linkage (white eye), linked loci, incomplete dominance, mutation | - |

### Breeding groups, ratio, litters
- A breeding cage holds one male and one or more females, up to the cage capacity. The player chooses who is in it; there is no auto-breeding, but a breeding cage keeps breeding until the player changes it.
- Two or more mature males in one cage fight (stress, R6) and the cage does not breed.
- Optimal ratio is 1 male : 2 females for all v1 species. Litter size per female is multiplied by a ratio factor (LEVELS.md, Balance): 1.0 for 1-2 females per male, lower above that.
- Litter size is random within a species range (LEVELS.md). Offspring sex is 50/50. Each offspring gets one random allele from each parent per locus.
- Mating needs health >= 50 and stress < 50 in both parents.
- Unweaned pups stay with the mother and do not count toward cage capacity. At weaning they must be moved, shipped or handed over within 3 days or they count as overcrowding.

### Cohorts and individuals
- Flies are cohorts: one per bottle, counts per phenotype class, no names. Internally the game tracks genotype counts. Mating in a bottle is random: offspring frequencies are the product of the male and female allele frequencies of the bottle's adults, drawn with sampling noise.
- Mice and rats are individuals: ID (name with name tags), sex, genotype knowledge, phenotype, health, stress.

### Lines and certificates
A line is a labelled group of breeders. Line goals are inspected in place: the breeders stay in the colony, marked as line stock (auto-reserved).
- **Verified line (genotype G, N breeders):** at least N breeders, at least N/2 of each sex, all with known homozygous genotype for every locus in G. Recessive phenotypes count as known; dominant ones need a gene test or pedigree.
- **Proven line:** a Verified line plus one clean round: every litter born to the line's breeders in one breeding round (or a sample of at least 20 flies) matches G and shows no defect phenotype.

## Funder goals

- A goal is {deliverable, count, window, provenance}. Deliverables: subjects of any phenotype, subjects with a phenotype or known genotype, a Verified or Proven line.
- **Goal board** (Office wall): lists the level's whole goal chain from day 0, with counts and windows, so players can plan. Goals become active one at a time; a goal's window starts when the previous goal is delivered. The funder memo anounces each activation.
- **Provenance:** a goal marked "bred in-house" (the default) only accepts subjects born in the colony. Offspring of bought animals count as bred in-house. Goals marked "any source" also accept catalog animals.
- **Eligible:** matches the deliverable and provenance, has reached deliverable age (flies adult, mammals weaned), and is not reserved or line stock.
- **Delivery:** the Courier comes automatically when eligible stock reaches the open count + 2, or at the deadline. The player can call the Courier at any time to ship a partial batch. Partial deliveries add up. The Courier picks randomly among eligible subjects; mark subjects "reserve" to keep them. Delivered subjects leave the colony.
- **Payout** is paid when the cumulative count is complete.
- **Overdue:** after the deadline the payout decays linearly to 0 over an overdue window of ceil(0.25 x window) days. If the count is still incomplete at the end of the overdue window, the goal is missed.
- Hit: funds payout and trust. Miss: funds penalty of 25% of the payout and trust -10. The chain then continues with the next goal.

## Trust

- Trust is 0-100, starts at 10 in level 0 and carries over between levels. It cannot go below 0, and reaching 0 does not end anything; it only locks experiments.
- Tiers: T0 0-24 (hand-over only), T1 25-49 (Low risk experiments), T2 50-74 (Medium), T3 75-100 (High).
- Gains: goals, successful own-run experiments, passed inspections (+2).
- Losses: missed goal -10, failed all-or-nothing experiment -ceil(max/3), failed inspection -15.
- Locked experiments are shown with their required tier, so players see what trust buys.
- Late in the run trust stops gating and becomes a buffer against penalties. The ledger is in LEVELS.md.

## Experiments

Experiments are run in the Lab. Each has a required trust tier, a complexity C (1-5), a risk (Low, Medium, High), a number of subjects, a duration and a payout mode.

### Two ways to play one
1. **Hand over (contract, always available, T0).** You supply the subjects to the Mad Scientist. They leave the colony. No risk, no welfare exposure, no trust. Fee = 0.3 x Base x C.
2. **Run it yourself (requires the tier).** The subjects stay in your colony, are unavailable for the duration and take the risk effects. Pays funds and trust scaled by complexity and risk.

Surplus is separate from contracts: any subject can be sent to the Mad Scientist at any time for a small surplus fee (LEVELS.md). The Courier collects it the next day.

### Payout
- Max funds = Base x C x Rf. Base by species: flies $100, mice $400, rats $800. Rf: Low 1.0, Medium 1.5, High 2.5.
- Max trust = min(15, C x Rt). Rt: Low 1, Medium 2, High 3.
- LEVELS.md lists the resulting values for every experiment.

### Risk table (per subject)

| Risk | Base success p | Stress | Health | Death chance |
|---|---|---|---|---|
| Low | 0.90 | +10 | 0 | 0% |
| Medium | 0.75 | +25 | -10 | 2% |
| High | 0.55 | +45 | -25 | 8% |

Effects apply to every subject whether or not it "succeeds". Cohorts apply them to the cohort values and as a death fraction. Success chance per subject p = base p x min(1, health/100) x (1 - stress/200) at the start of the run, so a stressed colony fails.

### Payout modes
- **Scaled:** funds and trust = max x (successful subjects / subjects), rounded.
- **All-or-nothing:** pays the maximum if successes >= quota, otherwise 0 funds and the trust penalty. Quota = ceil((base p - 0.10) x subjects).
- The experiment sheet shows the current chance of meeting the quota (or the expected payout for Scaled), computed from the chosen subjects' health and stress.
- Each experiment can be run once per level unless marked repeatable.

### Why a player says no
Own-run pays 3-8x the hand-over fee but raises stress and lowers health, which stop breeding and feed inspections. Hand-over drains stock that goals also want.

## Welfare rules

- Rules are what the Inspector checks. The simulation effects behind them (hunger, dirt, stress, fights) apply in every level whether or not the rule is active.
- The ruleset is cumulative, one new rule per level. The Welfare Handbook (Office desk) lists the active rules.

| Rule | Checks | From |
|---|---|---|
| R1 food and water | no cage or bottle empty at inspection or for more than 1 day since the last one | L1 |
| R2 cleanliness | every cage cleanliness >= 30 | L2 |
| R3 density | no cage above its adult capacity | L3 |
| R4 defects and culls | at most 1 litter with a defect phenotype and at most 5 culls (mice) or 3 (rats) per level | L4 |
| R5 enrichment and stress | every mammal cage has an enrichment kit; no animal above stress 70 for more than 3 days | L5 |
| R6 male rivalry | no cage with two mature males for more than 3 days | L6 |
| R7 ethics paperwork | every own-run experiment filed (1 day, $100 each) | L7 |

- **Density is a soft cap.** A mammal cage can be filled up to 150% of capacity, rounded down (mice 7, rats 4), at a stress cost and with breeding stopped. A fly bottle is a hard cap: no flies emerge above 150.
- **Inspection:** one per level, announced by memo and PA 3 days ahead. L2 has a practice inspection (report only, no fine, no trust change). From L3: pass = trust +2; fail = Warning, fine $300 x level and trust -15. A second fail in the same level loses the level.
- **Extra inspection:** from L5, trust below 25 or a failed High-risk experiment schedules one extra announced inspection.
- Core tension: deadline pressure pushes toward overcrowding, carrier pairings and risky experiments; the rules punish exactly that.
- Culling is instant and free but causes stress in the cage and counts toward R4. Flies can be culled without penalty. Surplus hand-over and selling (internal market) are the slower, penalty-free alternatives.

## Win / lose

This table is the only definition of failure.

| Situation | Consequence |
|---|---|
| Goal overdue | payout decays linearly to 0 over the overdue window |
| First missed goal in a level (not the final goal) | funds -25% of payout, trust -10, chain continues |
| Second missed goal in a level, or the final goal missed | **level lost** |
| Inspection failed | Warning: fine $300 x level, trust -15 |
| Second failed inspection in a level | **level lost** |
| Funds below zero for 10 consecutive days | **level lost** |
| No subjects of the level's species left and funds cannot buy any | **level lost** |

- **Level cleared:** the final goal is delivered. The player may stay until the end of the level's total window to finish experiments or contracts, or close the level at once.
- **Level lost:** restart the level or load a save. A restart resets funds, stock, infrastructure, upgrades and events to the level start. Trust keeps the value it had when the level ended.
- **Win:** clear L7. No endless mode in v1.

## Resources and economy

- **Food and water:** flies get one medium per bottle (food and water in one, bought per refill). Mammals have a daily running cost per adult that covers food, water and bedding.
- **Funds:** earned from goal payouts, experiments, contracts, surplus and sales. Spent on infrastructure, wages, running costs, catalog orders, gene tests and upgrades. Funds reset every level, so money is a within-level constraint. Each level's start funds cover the T_min plan with a margin; waste, fines and events are what make money tight.
- **Capacity:** animal room > rack > cage (or bottle). An animal room holds up to 6 racks. A rack holds a fixed number of cages per species. Cages and racks are bought separately. A cage has a species-specific adult capacity.
- **Staff:** one keeper serves one animal room. Wages are per day. Hiring is possible from L2.
- All prices and rates are in LEVELS.md, Balance.

## Subjects

- Flies (cohorts): counts per phenotype class, one health and stress value per cohort, no names.
- Mice and rats (individuals): ID (name with name tags), health, stress, genotype knowledge, phenotype. Subjects can die; a death raises the stress of cage mates.

## Funder e-mail and memos

- **Memos** carry everything that matters: goal activations, inspection notices, event choices. They appear on the Office desk.
- **E-mail:** the desktop PC on the Office desk shows a mail icon with the unread count. Mail content is never important: business fluff, absurd and funny. Each mail has 2-3 reply buttons that all do the same thing.
- Unanswered mail is the punishment hook: for each day a mail is older than 5 days, there is a 10% chance of a punishment event (Mad Scientist, Lazy Co-Worker, Bureaucrat). Answering is one click.

## Events

L1-L3 events are scripted (fixed day, same every run). From L4, each level keeps its scripted key events and adds a random pool. The pool fires about once per 15 days in L4, rising to once per 10 days in L7. Day ranges and options are in LEVELS.md.

| Actor | Event | Trigger | Player response | Consequence if ignored |
|---|---|---|---|---|
| Mad Scientist | takes a breeding couple | unanswered mail; scripted L3, L6 | pay to keep them, or accept the surplus fee | the couple leaves the colony |
| Mad Scientist | botched experiment | unanswered mail; scripted L4 | supply N subjects within 5 days | trust -5 |
| Mad Scientist | forgets to close the freezer | random from L4 | use content to breed animals (potietal overbreeding) | loose the backup |
| Lazy Co-Worker | blocks a rack for 1 day | unanswered mail; scripted L1 | make coffee ($10) to end it after 1 hour | no feeding, cleaning or moving in that rack; animals inside keep breeding |
| Bureaucrat | experiment proposal | random, from L4 | print it (animal db) or 1 day of keeper time | counts as a failed rule at the next inspection |
| Bureaucrat | list of animals | after a High-risk experiment | print it (animal db) or 2 days of keeper time | counts as a failed rule at the next inspection |
| Bureaucrat | compliance course | trust below 25 | take it: 1 day of keeper time, trust +3 | trust -3 |
| Keeper | calls in sick | scripted L2, L3, L7; random from L4 | manual care | neglect in that room |
| Keeper | mixes up sexes | random from L4, more likely with more racks | check the cage (click) | two males in a cage or an unplanned pregnancy |
| Keeper | forgets to feed | random from L4, rare | refill by hand | one cage unfed for a day |
| Edward Creek | discontinued line | random from L4, more likely the more you buy | restore from the freezer | that genotype cannot be bought this level |
| Edward Creek | shipping delayed | scripted L1 (first order); random later | none | +1 or 2 days |
| Environment | disease in a cage | random from L4; scripted L5 | medicine, or isolate (cage stops breeding 7 days) | health -5 per day |
| Environment | escape | random, scales with animal count | none | lose one animal or 5% of a cohort; vestigial flies cannot escape |
| Environment | construction work | scripted L5 | move racks to an another room | stress +20 in that room |
| Environment | flooding | scripted L6 | move the cages to free rack slots or another room within 2 days | cleanliness 0 in the flooded racks |
| Inspector | inspection | scripted per level; extra from L5 | prepare | see Welfare rules |

## Upgrades and shop

Every item is available in every level in v1, with two exceptions: hiring keepers starts in L2 (story), and gene tests and the gene sequencer start in L2. Prices are in LEVELS.md.

- Infrastructure: bottles or cages, racks, animal rooms.
- Edward Creek catalog: enables buying subjects. Catalog animals are not "bred in-house".
- Internal market: sell subjects at 50% of the catalog price.
- Keeper: serves one animal room.
- Animal db: list view of all cohorts and animals (without it you page through a clipboard); prints Bureaucrat paperwork.
- Name tags: names for mammals; named animals gain 25% less stress.
- Enrichment kit: per cage; faster stress decay; required by R5.
- Medicine: per animal; cures disease.
- Freezer: stores one line (2 breeders' worth of embryos); thawing takes 5 days and gives 2 breeders. Protects against discontinued lines and losses.
- Gene sequencer (from L2): gene tests cost half and take 1 day instead of 3.

## Rooms and presentation

- Rooms in a row, connected by door arrows: Office, Lab, Animal room 1, and any bought animal rooms after it. L1 starts with all three base rooms.
- Office: goal board, desktop PC (mail), catalog and market terminal, Welfare Handbook, Geneticist's Handbook, hiring.
- Lab: experiment bench, Mad Scientist's desk (hand-overs and surplus), gene test machine (from L2).
- Animal room: up to 6 racks; feeding, cleaning, petting, moving subjects.
- Walking avatar (Sierra Adventures style). The avatar needs to walk to the correct location to use resources like the PC. Clicking a door lets the avatar walk to it, when it has reached the door, the room changes. "Blocked" means the object is unusable, avatar still can walk around.
- Screen: 640 x 480, fixed 256-colour palette, bitmap font. Top status bar (day, funds, trust, speed buttons, mail icon). Middle is the room backdrop with clickable hotspots. Bottom is the message box for look-at text and context buttons.
- Title screen with New game, Load and Full screen. New memos open as a portrait dialog; the clock stops while one is open, and "Later" leaves a decision in the memo tray.
- Left click = Do (select, use, confirm). Right click = Look (description, joke, or the exact percentage behind a chance).
- Technology matches Sierra's Creative Interpreter (SCI2, VGA)
- Windows (Punnett grid, cohort card, experiment sheet, mail, goal board) are drawn inside the canvas, not as DOM. The two-locus Punnett grid (16 cells) is the layout to prototype first.
- Art: one backdrop per room, small sprites (staff, mouse and rat, bottles), flies as moving specks (1 speck = about 10 flies). 2-4 animation frames at most.
- Audio is out of scope for v1.

## Levels

Summary here, detail in LEVELS.md.

0. Intro: application accepted, job as animal keeper, controls tutorial.
1. Flies: 100 bred, 100 more in four days (any source), 500 bred, 40 sepia-eyed. Promotion at the end.
2. Mice, the Nursery: 6 albinos using provided albino testers. Free keeper, practice inspection.
3. Mice: 10 albinos from hidden carriers, no tester provided.
4. Mice: 20 known non-carriers of wobbly.
5. Rats: 20 hooded, then 8 hooded and docile.
6. Rats: Verified line RX-7 (hooded and docile), 10 breeders.
7. Rats: Proven line RX-7, then 40 RX-7 rats. Full audit. Win.

## Scope

**Demonstrator D0:** flies, one animal room, 2 goals, one marker locus, the L1 phenotype preview, speed control, starvation; 1 hand-over and 1 own-run experiment as stretch.
**v1 full:** levels 0-7, flies, mice and rats, 3 base rooms plus buyable animal rooms, experiments with trust tiers, about 30 data-driven events, goals and inspections, manual save slots.

## Demonstrator D0 ("Bottle Day")

Purpose: prove that reading the preview and managing bottles is fun for about 5 minutes. Cut everything else.

- One screen: Animal room backdrop, 1 rack with 2 bottle slots. A desk hotspot opens the goal board and mail. No Office or Lab screens yet.
- Stock: 12 line SE-1 flies (6 m, 6 f), sepia carriers by papers. 1 locus (sepia), plus the medium need.
- Mechanics: speed 0/1/2/4, feed bottle, split cohort into a new bottle, bottle capacity 150, random mating in a bottle, phenotype preview, reserve flag, courier with the count + 2 rule and manual call, starvation.
- Goals: G-a "100 flies" (window 24 days) then G-b "40 sepia-eyed flies" (window 24 days). Funds $250, bottle $40.
- Decisions that change the outcome: reserve sepia flies before G-a ships, and split into two bottles for G-b (one bottle gives about a 16% chance of 40 sepia, two make it almost certain).
- One event: Lazy Co-Worker blocks the rack for 3 days.
- Stretch D1: add hand-over H1.1 and own-run experiment E1.1 from LEVELS.md.
- Build order: (1) headless sim core with a seeded RNG and unit tests for genetics, breeding yield and delivery rules; (2) canvas shell: 320x200 integer scaling, bitmap font, hotspots, message box; (3) bottle and cohort UI with the preview window; (4) goals, courier; (5) the event and the lose state.
- Done when: a new player can win in under 6 minutes, at least one decision changes the outcome, and starving the flies is possible and visible.

## Technology

- Playable in the browser. One HTML5 canvas, 640x480 (UI laid out in 320x240 units at 2x), art painted at native resolution and snapped to the fixed palette, integer upscale, nearest-neighbour scaling. Mouse only.
- Plain JavaScript, no backend. The simulation is a pure function of state and a seeded RNG so it can be tested headless. Scripted events are part of the level data.
- Game speed is user-controlled (speed = 0 is paused).
- Save: manual slots in localStorage; export later.

## Non-goals

Multiplayer, accounts, backend, high-resolution or animated art beyond the budget above, mobile-first layout, endless mode, localization, audio in v1, full real-genetics fidelity (linkage maps, polygenic traits), mammal ageing.

## Similar games

- https://store.steampowered.com/app/4435150/Rat_Overflow
- Theme Hospital (Bullfrog, 1997): the structural model.
- Sierra SCI adventures: visual style, point and click, message boxes, look-at jokes.

## Decisions (draft 3)

1. Theme Hospital is the structure model; Sierra is only the interface / visuals.
2. 1 day = 4 s; trust tiers at 25/50/75; T_min uses a 90% success bar.
3. Hidden genotypes with known/unknown tracking and pedigree priors; no fly gene tests in v1; sex linkage after v1.
4. Rabbits after v1; zebrafish dropped.
5. Funds, stock and upgrades reset each level; trust persists, also across a restart.
6. Failure is defined only by the Win / lose table.
7. Line certificates are inspected in place; breeders stay.
8. Manual save slots, no autosave.
9. No morale; keepers have only wage and sick days.
10. All upgrades available in every level, except hiring and gene tests (from L2).
11. Mail content is never important; unanswered mail feeds punishment events.
12. L1-L3 events are scripted; random events from L4.
