# Colony Manager - Design

Status: draft 2. This file owns the rules. LEVELS.md owns the data (biology constants, levels, goals, contracts, experiments).

## Story

You start as an animal keeper at a private breeding and research facility, looking after one bottle of fruit flies. Keep them alive and productive and you are promoted to colony manager (the Funder presents a sash for "job well done"). From then on you answer to the Funder, who wants specific results by specific dates.

Tone: dark comedy. Corporate euphemisms, absurd memos, a PA announcer, subjects with personalities. Punishment is narrated (memos, the Funder's judgement) and systemic (trust, inspections, morale).

Cohorts (flies) are numbered. Higher animals get an ID ("Mouse 4711"). The Naming upgrade lets you give them names, which raises morale and makes culling and hand-overs read worse in the narration.

Species are unlocked by level. A failed goal costs trust, but the game moves on.

## Genre and references

A management sim in the structure of Theme Hospital (1997): a level is a facility with an objective list, staff to hire, rooms to equip, random emergencies, a PA announcer and visiting inspectors. Presentation is 90s point and click on fixed 320x200 backdrops (see Presentation).

| Theme Hospital | Colony Manager |
|---|---|
| Reputation | Trust (0-100, tiers unlock experiments) |
| Level objectives (cure N, earn $X by date) | Funder goals {deliverable, count, deadline} |
| VIP visit | Welfare inspection, announced by memo |
| Research department | Experiments (own-run or hand-over) |
| Hire doctors, nurses, janitors | Hire keepers, later more co-workers |
| Emergencies | Events (Mad Scientist, Bureaucrat, ...) |
| PA announcer | PA announcer: deadlines, inspections, absurd notices |
| Cash | Funds |

90s constraints we keep: fixed resolution, fixed 16-colour palette, two-button cursor, message boxes, manual save slots (no autosave), a printed-manual feel (the Welfare Handbook is an in-game object), no tutorial pop-ups beyond the PA announcer.

## Characters

- Colony Manager (player). Level 1: keeper who does chores by hand. From level 2: manager who hires keepers.
- Funder (sets goals, provides funds, sends e-mails).
- Animal Keeper (hireable staff, takes care of the **needs** of animals in **one** room; has skill, wage, mood, sick days).
- Mad Scientist (lives in the Lab, receives hand-overs, screws up everything).
- Lazy Co-Worker (blocks racks, makes tasks slower).
- Bureaucrat (demands silly paperwork).
- Inspector (sent by the Funder; the VIP visit).
- Courier (picks up deliveries; no personality, one joke).

## Core loop (about 30 seconds)
0. Manual chores: feed animals and clean cages
1. Observe: subject needs, resources, trust, goal deadlines.
2. Assign: put subjects into cages and racks, pick breeding pairs or cohorts.
3. Resolve: time runs, resources and stats change, offspring are born, events fire.
4. Decide: answer events, hand over or run experiments, spend funds on upgrades.
5. Repeat, with rising demands.

## Time

- 1 game day = 4 seconds at speed 1. Speeds: 0 (pause), 1, 2, 4. Everything can be done while paused.
- A level is designed for 5-8 minutes at speed 1, which is 75-120 game days. Total deadline length per level is the cap; good play finishes earlier.
- Deadlines are computed, not guessed: deadline = ceil(T_min x (1 + margin)). T_min is the fewest days perfect play needs from the start stock (see LEVELS.md). The margin shrinks with the level: L1 100%, L2 60%, L3 40%, L4 35%, L5 25%, L6 20%.

## Pillars
Anything that does not serve one of these is cut.

### Needs
- basic: subjects have food, water
- extended: health and stress. 

Player has to take care of those needs until keepers are hired. They are paid per rack. Enrichments and petting reduce stress. Health issues have to cured with medicine. Neglect has visible consequences.

### Experiments
risk/reward actions that earn funds and results but cost subjects' wellbeing.

### Oversight
the funder sets goals with deadlines and sends welfare inspections. The welfare ruleset grows with each level. Cutting corners works until it does not.

### Breeding
subjects carry genes; offspring inherit by Mendelian rules; funder goals demand specific genotypes or phenotypes in specific numbers at specific times. 
- Each species has male and female individuals and an optimal proportion m/f for reproduction.
- Each subject has 2-4 loci, two alleles each. Alleles are dominant or recessive. Phenotype is derived from genotype.
- Offspring get one random allele from each parent per locus (Mendel). The player sees a Punnett preview for a chosen pairing; reading it is the core skill.
- (ASSUME) Phenotypes map to gameplay: eye colour (goal marker), hardiness (health), docility (stress), fertility (litter size). Recessive defect alleles cause inbreeding risk, so narrow gene pools are punished.
- Flies are tracked as cohorts: a count per genotype, no names, offspring drawn by expected ratios with sampling noise. Higher species are individuals with explicit genotypes and names.
- The player picks breeding pairs or cohorts; no auto-breeding.
- v1: 2 traits, 1 locus each, complete dominance. Later: incomplete dominance, linked loci, mutation events.
- m/f ratio in a cage is allways one male and one or more females.
- realistic gestation, maturation and lifespan per species.
- Offspring sex ratio is determinatited at random
- realistic genetics
- cohort crosses work (L1 only) basically randomized whith a ??? towards the goal. realistic genetics is introduced at L2.

### Punishment
- the Mad Scientist, Lazy Co-Worker and Bueraucrat show up as one form of punishment (they cost resources and time). 
- Funders e-mails have to be answered in time or he sends more e-mails or an Inspector.
- Some actions cost trust
- an animal dies because health issue was not treated or stress level was to high
- animals do not mate under stress
- miscarriges due to stress, healt problems or age

## Animal stats
set by the game
- sex
- age
- genetics

influencable by the player
- stress
- health
- food & water

### stress
caused by:
- culling
- population density
- more than one sexually mature males in one cage
- experiments

### health
health penalties caused by
- neglected cleaning
- low food & water
- to many pregnancies in short successinon
- pregnancy at high age
- miscarrige

## Species and progression
- Start: fruit flies (Drosophila). Short generation time, cheap, large cohorts, teaches Mendel with few loci.
- Ladder: flies -> mice -> rats -> rabbits or zebrafish -> ultimately (not in v1) white collar workers and the funder is an LLM testing it's abilities on the workers. breeding is (partitially :-) replaced by hiring) . Each tier has longer generation time, higher cost, smaller litters, individually named subjects, stricter welfare rules, and bigger payouts.
- New species unlock by level (clearing the funder goal chain earns trust). Funds buy upgrades inside a level: cage capacity, breeding speed, rooms, co-workers.
- Each run is a ladder of 4-6 levels, about 5-8 minutes each.

## Breeding and genetics

1. **Needs** - basic: food, water. Extended: health, morale, stress. Neglect has visible consequences (sprites change, PA complaints).
2. **Experiments** - trust-gated risk/reward. Hand them over safely for a fixed fee, or run them yourself for more money and trust at the cost of the subjects' wellbeing.
3. **Oversight** - the Funder sets goals with deadlines and sends inspectors. The welfare ruleset grows with each level. Cutting corners works until it does not.
4. **Breeding** - subjects carry genes; offspring inherit by Mendelian rules; goals demand specific genotypes or phenotypes in specific numbers at specific times.

## Species and progression

- v1 ladder: fruit flies (Drosophila) -> mice -> rats. Each tier has a longer generation time, higher cost, smaller or equal litters per cycle, individually tracked subjects, stricter welfare rules and bigger payouts.
- Post-v1: rabbits. Zebrafish are dropped (large clutches contradict the ladder). Final endgame (not v1): white-collar workers, breeding is partly replaced by hiring, and the Funder turns out to be an LLM testing its abilities on them.
- New species unlock by level. Each run is a ladder of 6 levels, about 5-8 minutes each.
- Each level starts from a defined stock, funds and shop. Funds and upgrades do not carry over. Trust does.

## Breeding and genetics

### Loci and phenotypes
- v1: 2 loci per species (a marker locus and a gameplay locus), complete dominance. Later: up to 4 loci, incomplete dominance, linked loci, mutation events.
- Optional defect locus (recessive, "wobbly"), counted separately from the loci above.
- Flies: sepia eyes (se, recessive; real autosomal marker) and vestigial wings (vg, recessive; real; flightless flies cannot escape). Mice: albino (c, recessive; real) and docility (d, recessive; fictional). Rats: hooded (h, recessive) and docility. Hardiness and fertility modifiers are fictional game genes. White eye is X-linked in real flies and is left for a post-v1 sex-linkage level.
- Phenotype map: marker = goal marker, hardiness = health, docility = stress, fertility = litter size. Recessive defect alleles cause inbreeding risk, so narrow gene pools are punished.

### Hidden genotypes (the core skill)
- Every subject always shows its phenotype. A genotype is known or unknown.
- Known: founders that arrive with papers, recessive phenotypes (aa is the only way to look recessive), and anything tested.
- Unknown: a dominant phenotype may be AA or Aa.
- Punnett preview: for a chosen pairing it shows the offspring probabilities weighted by what is known. An unknown dominant parent contributes 1/3 AA and 2/3 Aa (or the posterior if more is known). Reading the bars and deciding what to test is the skill.
- Tools to find out: a test cross (free, costs a generation) or a gene test (funds and days; the gene sequencing upgrade halves both).

### Sex, ratio, fertility
- Each species has an optimal male:female ratio (1:2 for all v1 species). Yield factor is 1.0 at the optimum and falls by 25% per 1.0x of deviation, floor 0.5. A cage without both sexes breeds nothing.
- Litter or clutch size = species base x fertility genotype x ratio factor. Breeding stops in an overfull cage.
- Offspring sex is 50/50. Offspring get one random allele from each parent per locus.

### Cohorts and individuals
- Flies are cohorts: counts per phenotype class, no names. Internally genotype counts are tracked; offspring are drawn from the expected ratios with sampling noise. The UI shows phenotype counts, and for a dominant class the expected genotype split as ratios until a sample test refines it.
- Mice and rats are individuals: ID, genotype knowledge, phenotype, stats, traits.
- The player picks breeding pairs or cohorts; there is no auto-breeding.

### Lines and certificates (proposal)
A "true-breeding line" is a labelled population with a certificate:
- **Verified line (genotype G, N breeders):** at least N breeders with at least N/2 of each sex, all with known homozygous genotype for every locus in G. Recessive phenotypes count as verified; dominant ones need a gene test.
- **Proven line:** a Verified line plus one clean generation: a litter or sample of at least 20 flies, or one litter of mammals, from two certified breeders in which every offspring matches G.
- Certificates are checked at delivery. A goal asks for one or the other; Proven pays more.

## Funder goals
- A goal is {deliverable, count, deadline}. Deliverable types: any subjects, subjects with a phenotype, true-breeding line of a genotype.
- Example ladder: L1 "100 flies by day 20". L2 "40 white-eyed flies by day 25". L3 "30 docile mice by day 30".
- Hit the goal: payout and trust. Miss it: funds and trust penalty; missing too many ends the run.

- A goal is {deliverable, count, deadline}. Deliverables: any subjects, subjects with a phenotype, a Verified or Proven line.
- Goals form a chain per level. The next goal arrives by e-mail when the previous one is delivered.
- **Delivery:** the Courier takes `count` units automatically at the deadline, or as soon as eligible stock reaches count + 2. Delivered subjects leave the colony. Mark cohorts or animals "reserve" to keep them out of pickups (so you do not ship your breeders).
- **Overdue:** after the deadline the payout decays linearly to 0 over an overdue window of ceil(0.25 x deadline window) days. After that the goal is missed.
- Hit: funds payout and trust. Miss: funds penalty of 25% of the payout and trust -10.
- Some goals are impossible by breeding in the time given and force a purchase (the vendor catalog).

## Trust

- Trust is 0-100, starts at 10 in level 1, persists across levels.
- Tiers: T0 0-24 (hand-over only), T1 25-49 (Low risk experiments), T2 50-74 (Medium), T3 75-100 (High).
- Gains: goals, successful own-run experiments, passed inspections (+2).
- Losses: missed goal -10, failed all-or-nothing experiment -ceil(max/3), warning from a failed inspection -15.
- Locked experiments are shown with their required tier, so players see what trust buys.

## Experiments

Experiments are advanced tasks run in the Lab. Each has a required trust tier, a complexity C (1-5), a risk (Low, Medium, High), a number of subjects, a duration and a payout mode.

### Two ways to play one
1. **Hand over (always available, tier T0).** You only do the breeding and supply the subjects to the Mad Scientist. No risk to the colony, no welfare exposure, fixed funds, no trust. The subjects leave the colony; what happens to them is the Scientist's department. Fixed fee = 0.3 x Base x C.
2. **Run it yourself (requires the tier).** The subjects stay in your colony, are unavailable for the duration, and suffer the risk effects. Successful runs pay funds and trust scaled by complexity and risk.

### Payout
- Max funds = Base x C x Rf. Base by species: flies $100, mice $400, rats $800. Rf: Low 1.0, Medium 1.5, High 2.5.
- Max trust = min(15, C x Rt). Rt: Low 1, Medium 2, High 3.
- LEVELS.md lists the resulting maximum funds and trust for every experiment.

### Risk table (per subject)
| Risk | Base success p | Stress | Morale | Health | Death chance |
|---|---|---|---|---|---|
| Low | 0.90 | +10 | -5 | 0 | 0% |
| Medium | 0.75 | +25 | -15 | -10 | 2% |
| High | 0.55 | +45 | -30 | -25 | 8% |

Stats are 0-100. Effects apply to every subject whether or not it "succeeds". Cohorts apply them to the cohort average and as a death fraction. Success chance per subject p = base p x min(1, health/100) x (1 - stress/200) at the start of the run, so a stressed colony fails.

### Payout modes
- **Scaled:** funds and trust = max x (successful subjects / subjects), rounded.
- **All-or-nothing:** pays the maximum if successes >= quota, otherwise 0 funds and the trust penalty. Quota = ceil((base p - 0.10) x subjects).
- Each experiment can be run once per level unless marked repeatable.

### Why a player says no
Own-run pays about 2-8x the hand-over fee but wrecks stress and morale, which feed inspections, deaths and the next breeding round. Hand-over drains breeding stock that goals also want.

## Welfare rules

- The ruleset is cumulative; each inspection checks every active rule. The Welfare Handbook (Office, desk) lists the rules active in the current level.
- Rules:
  1. R1 food and water
  2. R2 cleanliness of cage
  3. R3 maximum density per cage
  4. R4 enrichment and stress (high stress for too long fires an unwanted-behaviour event)
  5. R5 male rivalry (males kept together too long fight; injuries; event)
  6. R6 cull limits and a cap on defect-carrying litters
  7. R7 ethics-review paperwork (costs time and funds per own-run experiment)
- Ramp: L1 R1, L2 R1-2, L3 R1-3, L4 R1-4, L5 R1-5, L6 R1-7.
- **Inspection:** announced by memo and PA 3 days ahead. A pass gives trust +2. A fail is a Warning: fine of $500 x level and trust -15. A second fail in the same level closes the facility (level lost).
- Core tension: deadline pressure pushes toward overcrowding and inbreeding; the rules punish exactly that.
- Culling is possible but penalised. The penalty starts at 0 (flies) and rises by species. Selling to other researchers is an option; the internal marketplace is a buyable upgrade from level 2.

## Win / lose

Failure ladder, mild to severe:
1. Goal overdue: payout decays.
2. Goal missed: funds -25% of payout, trust -10.
3. Inspection failed: Warning (above).
4. **Level lost** (restart the level or load a save) when any of these hold:
   - two mandatory goals missed in one level
   - second failed inspection in one level
   - funds below zero for 10 consecutive days
   - trust reaches 0
   - all subjects dead and no funds to buy more
5. Win: clear the final level's goal. No endless mode in v1.

## Resources and economy

- **Food and water:** consumed per subject per tick. Flies get one "medium" (food and water in one); mammals need both.
- **Funds:** earned from goal payouts, experiments and contracts, sales; spent on cages, racks, rooms, staff wages, medium and food, catalog orders, gene tests.
- **Trust:** see Trust.
- **Genetic stock:** the lines and strains you hold.
- **Capacity:** room > rack > cage. A cage has a species-specific adult capacity (also the welfare density cap). A rack holds a fixed number of cages. A room holds a fixed number of racks, raised by the rooms upgrade.
- Prices scale roughly x10 per species step. All money values in LEVELS.md are first-pass tuning to be verified in the demonstrator.

## Subjects

- Flies (cohorts): counts per phenotype class, shared stats, no names.
- Mice and rats (individuals): ID (name with the Naming upgrade), 3 stats (health, morale, stress), genotype knowledge and phenotype, 1-2 traits (Stubborn, Curious, ...) that modify jobs, events or relationships. Subjects can die. Death lowers morale of cage mates.

## Events
some as punishment, some as randome events to make the goals harder to reach

| Actor | Event | Trigger | Choice | Consequence |
|--|--|--|--|--|
| Mad Scientist | takes a breeding couple away | unanswered e-mail | | lost animals |
| Mad Scientist | botches experiment | unanswered e-mail| | needs the same amount of animals quickly (extra task) |
| Lazy Co-Worker | turns up in frot of a rack| unanswered e-mail | cook coffee | blocks rack (rack unusable) |
| Bureaucrat | demands experiment proposal | random | print document | failed inspection |
| Bureaucrat | demands list of animals | high risk | print document | failed inspection |
| Bureaucrat | demands compliance course | low trust | take course | course successfully completed: trust raise |
| Animal Keeper | calls in sick | random | back to manual care taking)
| Animal Keeper | mixes up males and females | random, dependent on number of racks | check sexes | unplaned pregnancy, stress (2 males in one cage) |
| Animal Keeper | forgets to feed | random, rare | neglected animal |
| "edward river" | discontinued genetic line | random, increases with the number of animals bought | none | can't buy specific genotypes anymore |
| "edward river" | shipping delayed | random, increases with the number of animals bought | none | time lost |
| Environment | diseases | random | | random health penalty |
| Environment | subjects escape | random, increases with number of animals | | | lost animal |
| Environment | construction work | random | | random stress penalty |
| Environment | flooding | random | | healt penalty |
| Inspector | health and stress check | random, frequency raises with levels, experiment risk and low trust | | failed inspection lowers trust. at 0 trust, the game ends |

## Upgrades

- cages, racks, rooms
- "Edward River" catalog: enables buying subjects
- internal market: sell subjects
- animal keeper: care for basic needs per rack (hired staff)
- animal db: list view of cohorts and animals (without it you page through a clipboard)
- name tags: names for higher animals, morale bonus
- freezer: stores embryos, ovules, sperm; protects a line against a discontinued-line event
- gene sequencing equipment: gene tests cost half and take one day instead of three

## Rooms and presentation

- Three rooms in a row, connected by doors, in this order: Office, Lab, Animal housing.
  - Office: Funder e-mail, goal list, catalog and market terminal, Welfare Handbook, hiring.
  - Lab: experiment bench, Mad Scientist's desk (hand-overs), gene test machine.
  - Animal housing: racks, cages, feeding and cleaning.
- No walking avatar. The cursor is the manager's hand. Clicking a door arrow changes room instantly; there is no travel time. "Blocked" means the object is unusable, not that the way is blocked.
- Screen: 320x200, fixed 16-colour palette, 8x8 bitmap font. Top 12 px status bar (day, funds, trust, speed buttons). Middle 148 px is the room backdrop with clickable hotspots. Bottom 40 px is the message box for look-at text, PA announcements and context buttons.
- Left click = Do (select, use, confirm). Right click = Look (description or joke).
- Windows (Punnett grid, cohort card, experiment sheet, e-mail) are drawn inside the 320x200 canvas, not as DOM.
- Art: one backdrop per room, small sprites (staff 16x24, mouse and rat 12x8, bottles), flies as moving specks (1 speck = about 10 flies). 2-4 animation frames at most.
- Audio is out of scope for v1.

## Levels

Summary here, detail in LEVELS.md.

0. Intro: application accepted, job as animal keeper, controls tutorial.
1. Flies: 100, then 100 more in four days (buy), then 500, then 40 sepia-eyed. Promotion at the end.
2. Mice: 10 albinos.
3. Mice: 30 docile, defect-free.
4. Rats: 20 hooded.
5. Rats: Verified line RX-7 (hooded and docile).
6. Rats: Proven line and 40 RX-7 delivered. Full audit. Win.

## Scope

**Demonstrator D0 (see below):** flies, one room, 2 goals, one marker locus, hidden genotypes and the Punnett preview, speed control, 1 hand-over and 1 own-run experiment as stretch, starvation lose.
**v1 full:** levels 0-6, flies, mice and rats, 4-6 traits, 3 rooms, experiments with trust tiers, about 30 data-driven events, goals and inspections, manual save slots.

## Demonstrator D0 ("Bottle Day")

Purpose: prove that reading the Punnett preview and managing a bottle is fun for about 5 minutes. Cut everything else.

- One screen: Animal housing backdrop, 1 rack with 2 bottles. A desk hotspot opens the e-mail window. No Office or Lab screens yet.
- Stock: 12 line SE-1 flies (6 m, 6 f), genotype se/+ by papers. 1 locus (sepia), plus medium need. Wild type is dominant.
- Mechanics: speed 0/1/2/4, feed bottle, split cohort into a new bottle, bottle capacity 150, hidden genotypes, Punnett preview, sample gene test, courier pickup with the count + 2 rule, starvation lose.
- Goals: G-a "100 flies" (window 24 days) then G-b "40 sepia-eyed flies" (window 24 days). Funds $250, bottle $40.
- One event: Lazy Co-Worker blocks the rack for 3 days.
- Stretch D1: add hand-over H1.1 and own-run experiment E1.1 from LEVELS.md, to test whether the trust gate and the hand-over choice feel good.
- Build order: (1) headless sim core with a seeded RNG and unit tests for genetics, breeding yield and delivery rules; (2) canvas shell: 320x200 integer scaling, bitmap font, hotspots, message box; (3) bottle and cohort UI with the Punnett window; (4) goals, e-mail, courier; (5) the event and the lose state.
- Done when: a new player can win in under 6 minutes, at least one pairing decision changes the outcome, and starving the flies is possible and visible.

## Technology

- Playable in the browser. One HTML5 canvas, logical 320x200, integer upscale, nearest-neighbour scaling. Mouse only.
- Plain JavaScript, no backend. The simulation is a pure function of state and a seeded RNG so it can be tested headless.
- Game speed is user-controlled (speed = 0 is paused).
- Save: manual slots in localStorage; export later.

## Non-goals

Multiplayer, accounts, backend, high-resolution or animated art beyond the budget above, mobile-first layout, endless mode, localization, audio in v1, full real-genetics fidelity (linkage maps, polygenic traits).

## Similar games

- https://store.steampowered.com/app/4435150/Rat_Overflow
- Theme Hospital (Bullfrog, 1997): the structural model.
- Sierra SCI adventures: the interface model (two-button cursor, message boxes, look-at jokes).

## Assumptions to confirm

1. Theme Hospital is the genre and structure model; Sierra is only the interface.
2. 1 day = 4 s; trust tiers at 25/50/75; risk table and payout formulas above are first-pass.
3. Hidden genotypes with known/unknown tracking; sepia and vestigial instead of X-linked white eye in v1.
4. Rabbits after v1; zebrafish dropped.
5. Funds, upgrades and stock reset each level; trust persists.
6. Two missed goals, two failed inspections, or 10 days below zero lose a level.
7. Line certificates (Verified, Proven) are a proposal, not a decision.
8. Manual save slots, no autosave.
