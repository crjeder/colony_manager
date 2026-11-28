# Colony Manager - Levels

Rules live in DESIGN.md. This file holds data: constants, levels, goals, contracts and experiments.
Biology and timing numbers are meant to be realistic. All money values are first-pass tuning and must be verified in the demonstrator.

## 1. How the numbers are derived

- 1 game day = 4 s at speed 1. Level budget 75-120 days.
- T_min = fewest days perfect play needs from level start (start stock, enough funds, no events).
- Window = ceil(T_min x (1 + margin)). Overdue window = ceil(0.25 x window); payout decays linearly to 0 over it.

| Level | L1 | L2 | L3 | L4 | L5 | L6 |
|---|---|---|---|---|---|---|
| Margin | 100% | 60% | 40% | 35% | 25% | 20% |

- Experiment max funds = Base x C x Rf. Base: flies $100, mice $400, rats $800. Rf: Low 1.0, Medium 1.5, High 2.5.
- Experiment max trust = min(15, C x Rt). Rt: Low 1, Medium 2, High 3.
- Hand-over fee (contract, no risk, no trust) = 0.3 x Base x C.
- All-or-nothing quota = ceil((base p - 0.10) x subjects): Low 0.80, Medium 0.65, High 0.45 of subjects.
- Trust tiers: T0 0-24, T1 25-49 (Low), T2 50-74 (Medium), T3 75-100 (High).

## 2. Biology constants

| | Flies | Mice | Rats |
|---|---|---|---|
| Birth to adult | 10 days, all adults by day 12 | gestation 20 d, weaning 21 d, maturity 42 d | gestation 22 d, weaning 21 d, maturity 56 d |
| Offspring per mated female per cycle | 80 (capped by bottle capacity) | 7 per litter | 9 per litter |
| Next cycle | continuous | postpartum estrus: next litter 20 d after the last | next litter 22 d after the last |
| Optimal m:f | 1:2 | 1:2 | 1:2 |
| Cage capacity (adults) | bottle 150 | 5 | 3 (one trio) |
| Cage per rack | 4 bottles | 8 cages | 6 cages |
| Deliverable at | adult | weaning (21 d) | weaning (21 d) |
| Running cost (first pass) | $5 medium per bottle per 10 days | $0.30 per mouse per day | $0.80 per rat per day |
| Gene test (3 days, half price and 1 day with sequencer) | $5 per sample of 10 | $20 per animal | $30 per animal |
| Catalog "Edward River" | $0.60 per fly + $20 shipping, 2 days | $25 per mouse, 5 days | $40 per rat, 5 days |

Lifespans exceed level length for mammals and are not modelled. Flies live 40 days.
Wage of a hired keeper: $20 per day.

## 3. Level 0 - Intro

- Application accepted. First day as animal keeper.
- No goals, no payouts, no experiments. Trust 10.
- Tutorial tasks (PA announcer guides): read the Funder's welcome e-mail, look at the bottle (right click), feed the bottle (left click), find the Welfare Handbook, speed up time and pause it.
- Ends when the first bottle is fed; the Funder's first goal e-mail arrives.

## 4. Level 1 - Fruit flies

Role: keeper (chores by hand). Rules active: R1. Inspection: none. Starvation loses.

| | |
|---|---|
| Start stock | 12 wild-type flies (4 m, 8 f), 1 bottle, 1 rack (4 slots) |
| Funds | $250 |
| Shop | bottle $40, catalog (Edward River) $120, rack $100 |
| Trust | 10 at start (carried from L0) |
| Window total | 76 days = 5.1 min at speed 1 |

### Goals (mandatory chain)

| ID | Deliverable | Count | Window | T_min | Overdue | Payout | Trust | Notes |
|---|---|---|---|---|---|---|---|---|
| G1.1 | any flies | 100 | 24 d | 12 | 6 d | $300 | +10 | F1 emerges day 10-12 from 8 females x 80 eggs, capped at 150 per bottle |
| G1.2 | any flies | 100 | 4 d | 2 | 1 d | $200 | +6 | arrives on delivery of G1.1. Impossible by breeding. Needs the catalog bought first. 100 x $0.60 + $20 = $80 |
| G1.3 | any flies | 500 | 24 d | 12 | 6 d | $900 | +10 | seed 4 bottles from the reserve at once. 3 more bottles = $120 |
| G1.4 | sepia-eyed flies | 40 | 24 d | 12 | 6 d | $400 | +8 | Funder ships line SE-1: 12 flies (6 m, 6 f), se/+ by papers. Cross se/+ x se/+ gives 25% sepia. Two bottles give about 300 flies, about 75 sepia, P(fewer than 40) below 0.1% |

Goal payouts total $1,800; trust +34.

### Contracts (hand-over, risk None, trust 0)

| ID | Task | Subjects | Fee |
|---|---|---|---|
| H1.1 | Supply wild-type flies to the Mad Scientist | 40 | $30 |
| H1.2 | Supply sepia-eyed flies to the Mad Scientist (available during G1.4) | 60 | $60 |

### Experiments (own-run)

| ID | Name | Tier | C | Risk | Subjects | Days | Mode | Max funds | Max trust |
|---|---|---|---|---|---|---|---|---|---|
| E1.1 | Climbing Vigour Assay | T1 | 1 | Low | 50 | 2 | Scaled | $100 | +1 |
| E1.2 | Anaesthesia Recovery Study | T1 | 2 | Low | 80 | 3 | Scaled | $200 | +2 |
| E1.3 | Starvation Endurance Trial (locked teaser: max trust in L1 is 47) | T2 | 3 | Medium | 100 | 4 | All-or-nothing, quota 65 | $450 | +6 |

T1 (trust 25) is reached after G1.2 (10 + 10 + 6 = 26).

### Events
- Lazy Co-Worker blocks the rack for 3 days (around day 14).
- Catalog: shipping delayed by 1 day during G1.2 (30%). The 100% margin absorbs it.

## 5. Level 2 - Mice

Role: manager. First keeper hired for free by memo (wage $20 per day afterwards). Rules active: R1, R2. Inspection: day 70 (memo day 67).

| | |
|---|---|
| Start stock | 12 wild-type mice: 4 males (2 CC, 2 Cc), 8 females (4 CC, 4 Cc). Genotypes unknown, papers lost by the Mad Scientist |
| Funds | $1,200 |
| Shop | cage $60, rack $400, keeper, gene test, catalog, internal market $600 |
| Catalog note | the albino line is discontinued this level (otherwise 10 albinos for $450 would trivialise it) |
| Window total | 103 days = 6.9 min |

### Goals

| ID | Deliverable | Count | Window | T_min | Overdue | Payout | Trust | Notes |
|---|---|---|---|---|---|---|---|---|
| G2.1 | albino mice (cc) | 10 | 103 d | 64 | 26 d | $3,000 | +12 | gene test 3 d, pair 2 Cc males x 4 Cc females on day 3, litters day 23 and 43, weaned day 44 and 64, third litter day 63 weaned day 84. 8 litters x 7 pups x 25% = 14 expected, P(at least 10) about 90% by the second round, about 99% by the third |

Random pairing instead of tests gives about 0.44 albinos per litter. Reading the preview and testing first is the level.

### Contracts

| ID | Task | Subjects | Fee |
|---|---|---|---|
| H2.1 | Supply wild-type adult mice | 8 | $120 |
| H2.2 | Supply albino pups (competes with G2.1) | 6 | $240 |

### Experiments

| ID | Name | Tier | C | Risk | Subjects | Days | Mode | Max funds | Max trust |
|---|---|---|---|---|---|---|---|---|---|
| E2.1 | Open-Field Wellbeing Screen | T1 | 1 | Low | 10 | 1 | Scaled | $400 | +1 |
| E2.2 | Glucose Tolerance Panel | T1 | 2 | Low | 12 | 2 | Scaled | $800 | +2 |
| E2.3 | Aquatic Cognition Trial | T2 | 3 | Medium | 8 | 5 | All-or-nothing, quota 6 | $1,800 | +6 |
| E2.4 | Dietary Restriction Study | T2 | 3 | Medium | 10 | 28 | Scaled | $1,800 | +6 |
| E2.5 | Tumour Response Pilot | T3 | 4 | High | 10 | 21 | All-or-nothing, quota 5 | $4,000 | +12 |

Trust: carried in about 47. E2.1 and E2.2 (+3) reach T2 (50) early in the level. Maximum at end of level: 47 + 3 + 12 + 12 = 74, so E2.5 stays locked.

### Events
- Mad Scientist takes a breeding couple (around day 30). Options: pay $200 to keep them, or accept $150.
- Keeper calls in sick (day 45): rack unfed for 2 days unless you step in.
- Inspector announced for day 70.

## 6. Level 3 - Mice, docile and defect-free

Rules active: R1-R3 (density: 5 adults per cage). Inspection: day 75 (memo day 72).

| | |
|---|---|
| Start stock | 6 docile mice (dd): 2 males (1 KK, 1 Kk), 4 females (2 KK, 2 Kk). Defect allele k unknown. Founders are siblings |
| Funds | $1,500 |
| Shop | as L2, plus name tags $300 |
| Window total | 90 days = 6.0 min |

### Goals

| ID | Deliverable | Count | Window | T_min | Overdue | Payout | Trust | Notes |
|---|---|---|---|---|---|---|---|---|
| G3.1 | docile, defect-free (not kk) mice | 30 | 90 d | 64 | 23 d | $3,600 | +10 | gene test 3 d, pair KK males with Kk females and Kk males with KK females. 4 females x 7 pups = 28 per round; two rounds by day 64 weaned. Kk x Kk gives 25% kk, which cannot be delivered and counts toward the defect-litter note in the next inspection |

### Contracts

| ID | Task | Subjects | Fee |
|---|---|---|---|
| H3.1 | Supply docile mice | 10 | $120 |
| H3.2 | Supply defective (kk) pups. "The Scientist asked for them specifically" | 4 | $240 |

### Experiments

| ID | Name | Tier | C | Risk | Subjects | Days | Mode | Max funds | Max trust |
|---|---|---|---|---|---|---|---|---|---|
| E3.1 | Temperament Index | T1 | 2 | Low | 12 | 2 | Scaled | $800 | +2 |
| E3.2 | Sleep Reallocation Study | T2 | 3 | Medium | 10 | 14 | Scaled | $1,800 | +6 |
| E3.3 | Social Stress Paradigm | T2 | 4 | Medium | 10 | 21 | All-or-nothing, quota 7 | $2,400 | +8 |
| E3.4 | Tumour Response Pilot II | T3 | 5 | High | 10 | 28 | All-or-nothing, quota 5 | $5,000 | +15 |

### Events
- Mad Scientist botches an experiment and wants 6 docile mice back within 5 days.
- Bureaucrat demands the list of animals (3 days of keeper time).
- Density: a full cage triggers the R3 warning memo on the PA.

## 7. Level 4 - Rats, hooded

Rules active: R1-R4 (enrichment per cage, stress). Inspection: day 65 (memo day 62).

| | |
|---|---|
| Start stock | 9 rats, all Hh by papers: 3 males, 6 females, in 3 trio cages (cage cap 3, males kept apart) |
| Funds | $2,500 |
| Shop | cage $90, rack $600, enrichment kit $40 per cage, keeper, gene test, catalog, market |
| Window total | 88 days = 5.9 min |

### Goals

| ID | Deliverable | Count | Window | T_min | Overdue | Payout | Trust | Notes |
|---|---|---|---|---|---|---|---|---|
| G4.1 | hooded rats (hh) | 20 | 88 d | 65 | 22 d | $6,000 | +10 | pair on day 0, litters day 22 and 44, weaned day 43 and 65. 12 litters x 9 x 25% = 27 expected, SD 4.5, P(fewer than 20) about 6%. A third litter weans on day 87 |

### Contracts

| ID | Task | Subjects | Fee |
|---|---|---|---|
| H4.1 | Supply wild-type adult rats | 6 | $240 |
| H4.2 | Supply hooded rats (competes with G4.1) | 6 | $480 |

### Experiments

| ID | Name | Tier | C | Risk | Subjects | Days | Mode | Max funds | Max trust |
|---|---|---|---|---|---|---|---|---|---|
| E4.1 | Elevated Plus Maze | T1 | 2 | Low | 12 | 2 | Scaled | $1,600 | +2 |
| E4.2 | Social Isolation Study | T2 | 3 | Medium | 12 | 14 | Scaled | $3,600 | +6 |
| E4.3 | Implant Feasibility Pilot | T3 | 4 | High | 10 | 21 | All-or-nothing, quota 5 | $8,000 | +12 |

### Events
- Construction work (day 30, 5 days): stress +20 in the housing room unless you pay $300 for ear defenders.
- Bureaucrat demands a compliance course.
- Disease in one cage: isolate (lose breeding days) or treat ($400).

## 8. Level 5 - Rats, line RX-7

Rules active: R1-R5 (male rivalry: two males in one cage for more than 3 days fight). Inspection: day 60 (memo day 57).

| | |
|---|---|
| Start stock | 18 F1 rats, HhDd by papers: 6 males, 12 females, in 6 trio cages |
| Funds | $3,000 |
| Shop | as L4 |
| Window total | 82 days = 5.5 min |

### Goals

| ID | Deliverable | Count | Window | T_min | Overdue | Payout | Trust | Notes |
|---|---|---|---|---|---|---|---|---|
| G5.1 | Verified line RX-7: hooded and docile (hh dd) | 6 breeders (3 m, 3 f) | 82 d | 65 | 21 d | $9,000 | +12 | F1 x F1 gives 1/16 double recessives. 12 females x 9 pups x 2 litters = 216 pups, 13.5 expected, at least 3 of each sex about 92%. Recessive phenotypes count as verified, no gene test needed. First litters alone give 6.75 expected, so lucky players finish by day 43 |

Proven is not possible this level: the F2 breeders mature on day 78 and a clean generation weans after the window.

### Contracts

| ID | Task | Subjects | Fee |
|---|---|---|---|
| H5.1 | Supply F1 (wild-type) rats | 8 | $240 |
| H5.2 | Supply hooded rats | 6 | $480 |

### Experiments

| ID | Name | Tier | C | Risk | Subjects | Days | Mode | Max funds | Max trust |
|---|---|---|---|---|---|---|---|---|---|
| E5.1 | Behavioural Phenotyping Battery | T1 | 2 | Low | 12 | 3 | Scaled | $1,600 | +2 |
| E5.2 | Chronic Stress Paradigm | T2 | 4 | Medium | 12 | 21 | Scaled | $4,800 | +8 |
| E5.3 | Long-Term Toxicology Pilot | T3 | 5 | High | 12 | 28 | All-or-nothing, quota 6 | $10,000 | +15 |

### Events
- Male rivalry: fights in any cage with two males (injury, stress +30, morale -10 for the cage).
- Mad Scientist takes a breeding couple (day 25): the couple may hold exactly the double recessives you need.
- Flooding in the housing room (day 40): relocate cages or lose R2 compliance.

## 9. Level 6 - Rats, the audit (final)

Rules active: R1-R7 (cull cap 5 per level, at most 1 defect-carrying litter, ethics paperwork: each own-run experiment costs 1 day and $100). Inspection: full audit on day 60 (memo day 57). Failing it is a Warning; failing twice ends the level.

| | |
|---|---|
| Start stock | 6 certified RX-7 rats (hh dd): 2 males, 4 females. Plus 6 wild-type rats for experiments |
| Funds | $4,000 |
| Shop | as L5 |
| Window total | 78 days = 5.2 min |

### Goals

| ID | Deliverable | Count | Window | T_min | Overdue | Payout | Trust | Notes |
|---|---|---|---|---|---|---|---|---|
| G6.1 | Proven line RX-7 | 1 clean litter | 52 d | 43 | 13 d | $4,000 | +6 | breed two certified breeders; the litter must be all hh dd at weaning (day 43) |
| G6.2 | RX-7 rats (hh dd) | 40 | 78 d | 65 | 20 d | $8,000 | +9 | 4 females x 9 = 36 per round, so one round is not enough; two rounds give 72. Winning clears the game |

Win: deliver G6.2. Total payout $12,000 and trust +15.

### Contracts

| ID | Task | Subjects | Fee |
|---|---|---|---|
| H6.1 | Supply wild-type adult rats | 6 | $240 |
| H6.2 | Supply RX-7 rats (competes with G6.2) | 6 | $720 |

### Experiments

| ID | Name | Tier | C | Risk | Subjects | Days | Mode | Max funds | Max trust |
|---|---|---|---|---|---|---|---|---|---|
| E6.1 | Cognitive Battery | T2 | 3 | Medium | 12 | 14 | Scaled | $3,600 | +6 |
| E6.2 | Executive Aptitude Pilot ("the Funder's pet project") | T3 | 5 | High | 12 | 28 | All-or-nothing, quota 6 | $10,000 | +15 |

A successful E6.2 adds a closing memo hinting at the white-collar phase.

### Events
- The audit (day 60). Memo, PA announcement, Bureaucrat clipboard.
- Keeper calls in sick the week before the audit.
- Funder e-mail on day 70: "Great work. Hypothetically, how do you feel about humans?"

## 10. Trust ledger (maximum potential, to be tuned)

| Level | Start | Goals | Experiments reachable | End max |
|---|---|---|---|---|
| L1 | 10 | +34 | +3 (Low only) | 47 |
| L2 | 47 | +12 | +15 (E2.1-E2.4) | 74 |
| L3 | 74 | +10 | +16 (E3.1-E3.3) | 100 |
| L4 | 100 | +10 | cap | 100 |

Penalties (missed goals, failed experiments, warnings) keep real play far below this; the design target is T2 during L2, T3 in L3 at the earliest and L4 for typical play.
