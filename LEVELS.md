# Colony Manager - Levels

Rules live in DESIGN.md. This file holds data: balance constants, biology, levels, goals, contracts and experiments.
Biology and timing numbers are meant to be realistic. All money values are first-pass tuning and must be verified in the demonstrator. Probabilities are approximations (normal or Poisson) and must be checked by simulation.

## 1. How the numbers are derived

- 1 game day = 4 s at speed 1. Level budget about 70-105 days.
- T_min = first day, counted from the goal becoming active, by which perfect play (start stock, enough funds, no random events) meets the count with at least 90% probability.
- Window = ceil(T_min x (1 + margin)). Overdue window = ceil(0.25 x window); payout decays linearly to 0 over it.
- Experiment max funds = Base x C x Rf. Base: flies $100, mice $400, rats $800. Rf: Low 1.0, Medium 1.5, High 2.5.
- Experiment max trust = min(15, C x Rt). Rt: Low 1, Medium 2, High 3.
- Hand-over fee (contract, no risk, no trust) = 0.3 x Base x C.
- All-or-nothing quota = ceil((base p - 0.10) x subjects): Low 0.80, Medium 0.65, High 0.45 of subjects.
- Start funds = cost of the T_min plan (wages, running costs, tests, infrastructure) plus a margin.

### Level overview

| Level | Species | Margin | Window total | Minutes | Funds | Rules | Genetics step (DESIGN.md ladder) |
|---|---|---|---|---|---|---|---|
| L1 | flies | 100% | 76 d | 5.1 | $250 | R1 | 1: 3:1 from known carriers |
| L2 | mice | 80% | 74 d | 4.9 | $800 | R1-R2 (practice) | 2: recessive reveals genotype, test cross |
| L3 | mice | 60% | 103 d | 6.9 | $3,500 | R1-R3 | 3: hidden dominants, tester or gene test |
| L4 | mice | 45% | 98 d | 6.5 | $3,500 | R1-R4 | 4: defect carriers, pedigree knowledge |
| L5 | rats | 35% | 89 d | 5.9 | $4,500 | R1-R5 | 5: two loci, reserve before shipping |
| L6 | rats | 25% | 85 d | 5.7 | $5,000 | R1-R6 | 6: best cross for a double recessive |
| L7 | rats | 20% | 83 d | 5.5 | $3,500 | R1-R7 | 7: hidden carrier in a line, Proven |

## 2. Balance

### Biology

| | Flies | Mice | Rats |
|---|---|---|---|
| Development | adult 10-12 days after laying | gestation 20 d, weaning 21 d, maturity 42 d | gestation 22 d, weaning 21 d, maturity 56 d |
| Offspring | one batch of 60-100 per female per 10-day cycle (uniform, mean 80); the batch emerges together on days 10-12 | litter 5-9 (uniform, mean 7) | litter 6-12 (uniform, mean 9) |
| Next cycle | every 10 days; flies breed from 2 days after emerging | postpartum estrus: next litter 20 d after the last | next litter 22 d after the last |
| Capacity | bottle 150 adults, hard cap: offspring above it are lost | cage 5 adults, soft cap to 7 | cage 3 adults, soft cap to 4 |
| Breeding group | random mating in the bottle | 1 male + up to 4 females | 1 male + up to 2 females |
| Deliverable at | adult | weaning | weaning |
| Lifespan | 40 days | not modelled | not modelled |

Ratio factor (multiplies litter or batch size per female):

| Females per male | 1 | 2 | 3 | 4 |
|---|---|---|---|---|
| Factor | 1.0 | 1.0 | 0.9 | 0.75 |

- Overbreeding: a female's 4th consecutive litter without a gap of at least one cycle costs health -20. No T_min plan uses more than 3.

### Needs

| Need | Rule |
|---|---|
| Fly medium | a refill ($5) lasts 10 days. Empty bottle: 10% of the cohort dies per day. In L1 the PA warns 2 days before. |
| Mammal food and water | a refill lasts 3 days per cage. Empty: health -10 per day for every animal in the cage. |
| Cleanliness (mammals) | 100 after cleaning, -10 per day, -20 per day if overfull. Below 30: health -3 per day. |
| Chores | one click per bottle or cage, instant. A keeper refills and cleans every cage in its room once a day. |

### Health (0-100)

- Starts at 100. +2 per day when fed, clean and not sick.
- Losses: hunger -10/day, dirt -3/day, disease -5/day until medicine, overbreeding -20, experiments (risk table).
- Below 50: no mating. Below 30: each pregnant female has a 10% miscarriage chance per day. 0: death.

### Stress (0-100)

- Founders start at 0. Decays 5 per day, 8 per day with an enrichment kit in the cage.
- Gains:
  - Overfull cage: +5 per day for every animal in it.
  - Two mature males in one cage: +10 per day for both.
  - Cull or death in the cage: +15 to cage mates.
  - Moved to another cage: +5.
  - Experiments: per the risk table.
  - Construction work: +20 once.
- Multipliers on gains: docile (dd) x0.5, name tags x0.75.
- Petting: -5 for every animal in the cage, once per cage per day, by hand.
- 50 or more: no mating. 70 or more: each pregnant female has a 5% miscarriage chance per day. 90 or more for 3 days: unwanted-behaviour event (bite or escape attempt) and 2% death chance per day.

### Prices

| | Flies | Mice | Rats |
|---|---|---|---|
| Container | bottle $40 | cage $60 | cage $90 |
| Containers per rack | 4 | 8 | 6 |
| Rack | $100 | $400 | $600 |
| Running cost | medium $5 per bottle per refill | $0.30 per adult per day | $0.80 per adult per day |
| Catalog animal | $0.60 per fly + $20 shipping, 2 days | $25, 5 days | $40, 5 days |
| Gene test | none in v1 | $20, 3 days | $30, 3 days |
| Surplus fee (Mad Scientist) | $0 | $5 | $10 |
| Market sale | $0.30 | $12 | $20 |
| Medicine (per animal) | - | $15 | $30 |

Species-independent:
- Animal room $1,000 (holds up to 6 racks).
- Keeper wage $20 per day.
- Edward River catalog $120.
- Internal market $600.
- Animal db $200.
- Name tags $300.
- Enrichment kit $40 per cage.
- Freezer $800.
- Gene sequencer $1,000 (from L2; halves gene test price, 1 day).
- Event items: ear defenders $300, coffee $10.
- Inspection fine: $300 x level number.
- Upgrades are bought per level; nothing carries over.

### Mail

- Frequency: one mail every 8 days in L1-L2, every 6 days in L3-L4, every 5 days in L5-L7.
- Each day a mail is older than 5 days: 10% chance of a punishment event, at most one per 5 days.

### Random event pool (from L4)

- About one event per 15 days in L4, 12 in L5, 10 in L6-L7.
- Pool: keeper sick (2 days), sexes mixed up, forgets to feed, disease, escape, discontinued line, shipping delay, Bureaucrat proposal.
- Scripted events of a level do not count toward the pool.

## 3. Level 0 - Intro

- Application accepted. First day as animal keeper. Trust 10.
- No goals, no payouts, no experiments.
- Tutorial tasks (the PA guides):
  1. Look at the goal board.
  2. Open the laptop and reply to the welcome mail.
  3. Look at the bottle (right click).
  4. Feed the bottle (left click).
  5. Find the Welfare Handbook and the Geneticist's Handbook.
  6. Speed time up and pause it.
- Ends when the first bottle is fed; G1.1 becomes active.

## 4. Level 1 - Fruit flies

Role: keeper (chores by hand, no hiring). Rules: R1. Inspection: none. Events scripted.

| | |
|---|---|
| Rooms | Office, Lab, Animal room 1 |
| Start stock | 12 wild-type flies (4 m, 8 f) in 1 bottle, 1 rack (4 bottle slots) |
| Funds | $250 |
| Trust | 10 (from L0) |
| Window total | 76 days = 5.1 min |

### Goals

| ID | Deliverable | Source | Count | Window | T_min | Overdue | Payout | Trust |
|---|---|---|---|---|---|---|---|---|
| G1.1 | any flies | in-house | 100 | 24 d | 12 | 6 d | $300 | +5 |
| G1.2 | any flies | any | 100 | 4 d | 2 | 1 d | $200 | +5 |
| G1.3 | any flies | in-house | 500 | 24 d | 12 | 6 d | $900 | +5 |
| G1.4 | sepia-eyed flies | in-house | 40 | 24 d | 12 | 6 d | $400 | +5 |

- **G1.1:** 8 females x 60-100 = at least 480 eggs, capped at 150 adults per bottle, so 138 F1 emerge on days 10-12. Founders are not bred in-house, so the Courier leaves them. Splitting into two bottles on day 0 ($40) gives about 288 F1.
- **G1.2:** shown on the goal board from day 0. With one bottle nothing new emerges inside the window, so the catalog is the route: $120 + 100 x $0.60 + $20 = $200, 2 days shipping. The first catalog order is delayed 1 day (scripted), still inside the window. Players who split on day 0 serve it from leftover F1 instead.
- **G1.3:** seed 4 bottles at once, each with at least 1 male and 2 females: 4 x 144 = 576 offspring. Bottles cost $40; emptying a bottle resets it.
- **G1.4:** the Funder ships line SE-1: 12 flies (6 m, 6 f), sepia carriers by papers. SE-1 x wild type gives no sepia, so SE-1 must stay apart. One bottle: 138 offspring, about 34 sepia, P(at least 40) about 16%. Two bottles (3 m, 3 f each): about 72 sepia, almost certain. Needs two free bottle slots: a second rack ($100) or two emptied G1.3 bottles.

Goal payouts total $1,800; trust +20.

### Contracts (hand-over, no risk, no trust)

| ID | Task | Subjects | Fee |
|---|---|---|---|
| H1.1 | Supply wild-type flies to the Mad Scientist | 40 | $30 |
| H1.2 | Supply sepia-eyed flies (available during G1.4) | 60 | $60 |

### Experiments (own-run)

| ID | Name | Tier | C | Risk | Subjects | Days | Mode | Max funds | Max trust |
|---|---|---|---|---|---|---|---|---|---|
| E1.1 | Climbing Vigour Assay | T1 | 1 | Low | 50 | 2 | Scaled | $100 | +1 |
| E1.2 | Anaesthesia Recovery Study | T1 | 2 | Low | 80 | 3 | Scaled | $200 | +2 |
| E1.3 | Starvation Endurance Trial (locked teaser: max trust in L1 is 33) | T2 | 3 | Medium | 100 | 4 | All-or-nothing, quota 65 | $450 | +6 |

T1 (25) is reached on delivery of G1.3 (10 + 5 + 5 + 5).

### Events (scripted)
- Day 14: Lazy Co-Worker blocks the rack for 3 days (coffee $10 ends it after 1 day). Medium lasts 10 days, so a bottle fed on day 10 is safe.
- First catalog order: shipping delayed 1 day.

## 5. Level 2 - Mice, the Nursery

Role: manager. A memo assigns one keeper to Animal room 1 on probation: no wage this level. Rules: R1-R2. Inspection: practice on day 50 (memo day 47), report only. Events scripted.

| | |
|---|---|
| Start stock | 2 albino males (cc). 2 wild-type males (1 CC, 1 Cc). 6 wild-type females (3 CC, 3 Cc). Wild-type genotypes unknown; records say half carry albino |
| Infrastructure | 1 rack (8 cage slots), 4 cages, keeper |
| Funds | $800 |
| Window total | 74 days = 4.9 min |

### Goals

| ID | Deliverable | Source | Count | Window | T_min | Overdue | Payout | Trust |
|---|---|---|---|---|---|---|---|---|
| G2.1 | albino mice (cc) | in-house | 6 | 74 d | 41 | 19 d | $1,500 | +8 |

- Best play: each albino male with 3 wild-type females (ratio factor 0.9). This is a test cross: a Cc female gives 50% albino pups, a CC female none. Litters day 20, weaned day 41: 3 Cc females x 6.3 pups x 0.5 = 9.5 expected, P(at least 6) about 95%.
- The preview shows why: albino male x unknown female = 25% albino; unknown male x unknown female = 6%.
- A litter of 6 or more with no albino pup drops that female's chance of being Cc below 2%. The game shows the update.
- The second round weans on day 61, inside the window, so weak play still passes.

### Contracts

| ID | Task | Subjects | Fee |
|---|---|---|---|
| H2.1 | Supply wild-type adult mice | 4 | $120 |
| H2.2 | Supply albino pups (competes with G2.1) | 4 | $240 |

### Experiments

| ID | Name | Tier | C | Risk | Subjects | Days | Mode | Max funds | Max trust |
|---|---|---|---|---|---|---|---|---|---|
| E2.1 | Open-Field Wellbeing Screen | T1 | 1 | Low | 6 | 1 | Scaled | $400 | +1 |
| E2.2 | Glucose Tolerance Panel | T1 | 2 | Low | 8 | 2 | Scaled | $800 | +2 |
| E2.3 | Aquatic Cognition Trial (locked teaser: max trust in L2 is 44) | T2 | 3 | Medium | 8 | 5 | All-or-nothing, quota 6 | $1,800 | +6 |

### Events (scripted)
- Day 30: keeper calls in sick for 1 day (manual care).
- Day 47: memo for the practice inspection.

## 6. Level 3 - Mice, albino from hidden carriers

Rules: R1-R3. Inspection: day 70 (memo day 67). Keeper wage applies from this level. Events scripted.

| | |
|---|---|
| Start stock | 12 wild-type mice: 4 males (2 CC, 2 Cc), 8 females (4 CC, 4 Cc). Genotypes unknown; records say half carry albino. No albino tester |
| Infrastructure | 1 rack, 4 cages, keeper |
| Funds | $3,500 (plan: wages $2,060, running $370, tests $240) |
| Window total | 103 days = 6.9 min |

### Goals

| ID | Deliverable | Source | Count | Window | T_min | Overdue | Payout | Trust |
|---|---|---|---|---|---|---|---|---|
| G3.1 | albino mice (cc) | in-house | 10 | 103 d | 64 | 26 d | $3,000 | +6 |

- **Route A, gene test:** test all 12 ($240, 3 days). On day 3 pair the 2 Cc males with 2 Cc females each. Litters day 23 and 43, weaned day 44 and 64. 8 litters x 7 x 25% = 14 expected, P(at least 10) about 91%.
- **Route B, buy a tester:** buy 2 albino males from the catalog ($50, arrive day 5) and give each 4 females (ratio factor 0.75). About 10.5 albinos by day 46 and 21 by day 66. Cheaper, and it repeats the L2 lesson without a provided tester.
- Random pairing without either route: about 0.44 albinos per litter.

### Contracts

| ID | Task | Subjects | Fee |
|---|---|---|---|
| H3.1 | Supply wild-type adult mice | 8 | $120 |
| H3.2 | Supply albino pups (competes with G3.1) | 6 | $240 |

### Experiments

| ID | Name | Tier | C | Risk | Subjects | Days | Mode | Max funds | Max trust |
|---|---|---|---|---|---|---|---|---|---|
| E3.1 | Novel Object Test | T1 | 1 | Low | 10 | 1 | Scaled | $400 | +1 |
| E3.2 | Metabolic Cage Panel | T1 | 2 | Low | 12 | 2 | Scaled | $800 | +2 |
| E3.3 | Aquatic Cognition Trial | T2 | 3 | Medium | 8 | 5 | All-or-nothing, quota 6 | $1,800 | +6 |
| E3.4 | Tumour Response Pilot (locked teaser) | T3 | 4 | High | 10 | 21 | All-or-nothing, quota 5 | $4,000 | +12 |

T2 (50) is reached after E3.1, E3.2 and G3.1 at best (44 + 3 + 6 = 53).

### Events (scripted)
- Day 30: the Mad Scientist takes a breeding couple. Pay $200 to keep them, or accept the $10 surplus fee.
- Day 45: keeper calls in sick for 2 days.
- Day 67: inspection memo. A full cage triggers an R3 reminder on the PA.

## 7. Level 4 - Mice, wobbly carriers

Rules: R1-R4. Inspection: day 75 (memo day 72). Scripted key event plus the random pool.

| | |
|---|---|
| Start stock | line DK-2, 6 siblings from a carrier x carrier pair: 2 males (1 KK, 1 Kk), 4 females (1 KK, 3 Kk). Genotypes unknown; the pedigree gives each 1/3 KK, 2/3 Kk |
| Infrastructure | 1 rack, 4 cages, keeper |
| Funds | $3,500 (plan: wages $1,960, tests about $620, running about $400, cages $180) |
| Window total | 98 days = 6.5 min |

### Goals

| ID | Deliverable | Source | Count | Window | T_min | Overdue | Payout | Trust |
|---|---|---|---|---|---|---|---|---|
| G4.1 | known non-carriers (KK) | in-house | 20 | 98 d | 67 | 25 d | $3,600 | +6 |

- Test the founders ($120, 3 days). On day 3 put the KK male with the KK female and two Kk females (ratio factor 0.9). Keep the Kk male out of breeding: Kk x Kk gives 25% wobbly pups, a defect litter under R4.
- KK x KK pups are known KK by pedigree, no test needed. KK x Kk pups are half KK and need a test ($20 each, 3 days).
- Litters day 23 and 43, weaned day 44 and 64, tested by day 47 and 67. Per round about 6.3 known by pedigree plus 6.3 tested KK. 25 expected by day 67, P(at least 20) about 96%.
- Lesson: test the parents once instead of every pup.

### Contracts

| ID | Task | Subjects | Fee |
|---|---|---|---|
| H4.1 | Supply carrier (Kk) mice | 6 | $120 |
| H4.2 | Supply wobbly (kk) pups. "The Scientist asked for them specifically." Breeding them uses the R4 defect-litter allowance | 4 | $240 |

### Experiments

| ID | Name | Tier | C | Risk | Subjects | Days | Mode | Max funds | Max trust |
|---|---|---|---|---|---|---|---|---|---|
| E4.1 | Temperament Index | T1 | 2 | Low | 12 | 2 | Scaled | $800 | +2 |
| E4.2 | Sleep Reallocation Study | T2 | 3 | Medium | 10 | 14 | Scaled | $1,800 | +6 |
| E4.3 | Tumour Response Pilot II (teaser: T3 is reached at the end of L4 at best) | T3 | 5 | High | 10 | 28 | All-or-nothing, quota 5 | $5,000 | +15 |

### Events
- Day 50 (scripted): the Mad Scientist botched an experiment and wants 6 mice within 5 days, or trust -5.
- Random pool starts (Balance).

## 8. Level 5 - Rats, two loci

Rules: R1-R5. Inspection: random day 45-60, memo 3 days ahead.

| | |
|---|---|
| Start stock | 18 F1 rats, HhDd by papers: 6 males, 12 females in 6 trio cages without enrichment kits |
| Infrastructure | 1 rack (6 slots, full), keeper |
| Funds | $4,500 (plan: wages $1,780, running about $1,450, enrichment $360, cages $270) |
| Window total | 89 days = 5.9 min |

### Goals

| ID | Deliverable | Source | Count | Window | T_min | Overdue | Payout | Trust |
|---|---|---|---|---|---|---|---|---|
| G5.1 | hooded rats (hh) | in-house | 20 | 59 d | 43 | 15 d | $4,000 | +4 |
| G5.2 | hooded and docile rats (hh dd) | in-house | 8 | 30 d | 22 | 8 d | $5,000 | +6 |

- **G5.1:** litters day 22, weaned day 43. 12 litters x 9 = 108 pups, 1/4 hooded = 27 expected, P(at least 20) about 94%. At weaning the Courier ships 20 hooded pups at once (count + 2 rule). About 1 in 4 hooded pups is also docile (6.75 expected): reserve them first, or the Courier takes about 5 of them.
- **G5.2:** active on delivery of G5.1 (day 43 at best). Reserved round 1 pups plus round 2 (weaned day 65) give 13.5 expected, P(at least 8) about 95%. Without reserving: about 8.5 expected, P about 60%.
- Non-hooded pups (75%) go to surplus or the market; rat cages hold 3.

### Contracts

| ID | Task | Subjects | Fee |
|---|---|---|---|
| H5.1 | Supply F1 (wild-type) rats | 8 | $240 |
| H5.2 | Supply hooded rats (competes with G5.1 and G5.2) | 6 | $480 |

### Experiments

| ID | Name | Tier | C | Risk | Subjects | Days | Mode | Max funds | Max trust |
|---|---|---|---|---|---|---|---|---|---|
| E5.1 | Elevated Plus Maze | T1 | 2 | Low | 12 | 2 | Scaled | $1,600 | +2 |
| E5.2 | Social Isolation Study | T2 | 3 | Medium | 12 | 14 | Scaled | $3,600 | +6 |
| E5.3 | Implant Feasibility Pilot | T3 | 4 | High | 10 | 21 | All-or-nothing, quota 5 | $8,000 | +12 |

### Events
- Day 30 (scripted): construction work for 5 days. Stress +20 in the animal room unless you buy ear defenders ($300).
- Day 50 (scripted): disease in one cage. Medicine $30 per rat, or isolate (cage stops breeding 7 days).
- Random pool.

## 9. Level 6 - Rats, Verified line RX-7

Rules: R1-R6. Inspection: random day 45-65, memo 3 days ahead.

| | |
|---|---|
| Start stock | 3 males: 1 hooded docile (hh dd), 2 wild type (HhDd by papers). 6 females: 3 hooded non-docile (hh; 2 Dd, 1 DD), 3 docile non-hooded (dd; 2 Hh, 1 HH). Female genotypes unknown; records say 2 of 3 carry |
| Infrastructure | 1 rack, 3 trio cages with enrichment kits, keeper |
| Funds | $5,000 (plan: wages $1,700, running about $1,100, tests $180, second rack and cages $1,050, enrichment $320) |
| Window total | 85 days = 5.7 min |

### Goals

| ID | Deliverable | Source | Count | Window | T_min | Overdue | Payout | Trust |
|---|---|---|---|---|---|---|---|---|
| G6.1 | Verified line RX-7 (hh dd), inspected in place | in-house | 10 breeders (5 m, 5 f) | 85 d | 68 | 22 d | $9,000 | +8 |

- Test the 6 females ($180, 3 days). On day 3 put the hh dd male with two heterozygous females: half their pups are hh dd. The HhDd males take the rest: 1/8 hh dd from a heterozygous female, none from a homozygous one.
- Litters day 25 and 47, weaned day 46 and 68. About 11 hh dd per round, 22.5 by day 68. P(at least 5 of each sex) about 97%.
- Untested random pairing (no 3-day delay): about 9 per round, 18 by day 65, P about 89%.
- Male pups from the first round mature on day 81, inside the window: separate them before then (R6).
- Proven is not possible this level: the first F2 breeders mature on day 81.

### Contracts

| ID | Task | Subjects | Fee |
|---|---|---|---|
| H6.1 | Supply wild-type rats | 8 | $240 |
| H6.2 | Supply hooded rats | 6 | $480 |

### Experiments

| ID | Name | Tier | C | Risk | Subjects | Days | Mode | Max funds | Max trust |
|---|---|---|---|---|---|---|---|---|---|
| E6.1 | Behavioural Phenotyping Battery | T1 | 2 | Low | 12 | 3 | Scaled | $1,600 | +2 |
| E6.2 | Chronic Stress Paradigm | T2 | 4 | Medium | 12 | 21 | Scaled | $4,800 | +8 |
| E6.3 | Long-Term Toxicology Pilot | T3 | 5 | High | 12 | 28 | All-or-nothing, quota 6 | $10,000 | +15 |

### Events
- Day 30 (scripted): the Mad Scientist takes a breeding couple. It is always the hh dd male and one of his females. Pay $400 to keep them, or accept the $20 surplus fee.
- Day 40 (scripted): flooding. Move the cages in the flooded rack to free slots or another room within 2 days, or their cleanliness drops to 0.
- Random pool.

## 10. Level 7 - Rats, the audit (final)

Rules: R1-R7 (ethics paperwork: each own-run experiment costs 1 day and $100). Inspection: full audit on day 60 (memo day 57). Failing it is a Warning; failing twice loses the level.

| | |
|---|---|
| Start stock | 6 certified RX-7 rats (hh dd): 2 males, 4 females. Hidden: 1 male and 1 female carry wobbly (Kk). Memo: "a sister line produced wobbly pups." Plus 6 wild-type females for experiments |
| Infrastructure | 1 rack, 4 cages with enrichment kits, keeper |
| Funds | $3,500 (plan: wages $1,660, running about $800, tests $180, enrichment $240) |
| Window total | 83 days = 5.5 min |

### Goals

| ID | Deliverable | Source | Count | Window | T_min | Overdue | Payout | Trust |
|---|---|---|---|---|---|---|---|---|
| G7.1 | Proven line RX-7: one clean round, inspected in place | in-house | all litters of one round | 56 d | 46 | 14 d | $5,000 | +6 |
| G7.2 | RX-7 rats (hh dd, not kk) | in-house | 40 | 27 d | 22 | 7 d | $8,000 | +8 |

- **G7.1:** test the 6 breeders ($180, 3 days) and pair on day 3 so the two carriers never share a cage. Litters day 25, weaned day 46. Untested: there is a 50% chance the carriers share a cage. Each litter from that female is then about 92% likely to contain a wobbly pup, which spoils the round and counts under R4.
- **G7.2:** active on delivery of G7.1 (day 46 at best). Round 1 gives 36 expected, P(at least 40) about 19%. Round 2 weans on day 68, 72 in total. Call the Courier for partial batches to save cages.

Win: deliver G7.2. Total payout $13,000, trust +14.

### Contracts

| ID | Task | Subjects | Fee |
|---|---|---|---|
| H7.1 | Supply wild-type rats | 6 | $240 |
| H7.2 | Supply RX-7 rats (competes with G7.2) | 6 | $720 |

### Experiments

| ID | Name | Tier | C | Risk | Subjects | Days | Mode | Max funds | Max trust |
|---|---|---|---|---|---|---|---|---|---|
| E7.1 | Cognitive Battery | T2 | 3 | Medium | 12 | 14 | Scaled | $3,600 | +6 |
| E7.2 | Executive Aptitude Pilot ("the Funder's pet project") | T3 | 5 | High | 12 | 28 | All-or-nothing, quota 6 | $10,000 | +15 |

A successful E7.2 adds a closing memo hinting at the white-collar phase.

### Events
- Day 52-54 (scripted): keeper calls in sick the week before the audit.
- Day 57: audit memo, PA announcement, Bureaucrat clipboard. Day 60: the audit.
- Day 70: Funder mail (fluff): "Great work. Hypothetically, how do you feel about humans?"
- Random pool.

## 11. Trust ledger (best case, to be tuned)

| Level | Start | Goals | Inspection | Experiments reachable | End max |
|---|---|---|---|---|---|
| L1 | 10 | +20 | - | +3 (E1.1, E1.2) | 33 |
| L2 | 33 | +8 | practice | +3 (E2.1, E2.2) | 44 |
| L3 | 44 | +6 | +2 | +9 (E3.1-E3.3) | 61 |
| L4 | 61 | +6 | +2 | +8 (E4.1, E4.2) | 77 |
| L5 | 77 | +10 | +2 | +20 (E5.1-E5.3) | 100 (cap) |
| L6 | 100 | +8 | +2 | cap | 100 |
| L7 | 100 | +14 | +2 | cap | 100 |

- Best case: T1 late in L1, T2 late in L3, T3 at the end of L4, cap in L5.
- Typical play loses about 10-15 per level to a missed goal or a failed experiment: T2 in L4, T3 in L5-L6.
- After T3, trust is a buffer against penalties, not a gate.
