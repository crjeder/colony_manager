# Colony Manager - Design

Status: draft 3. This file owns the rules. LEVELS.md owns the data (balance constants, biology, levels, goals, contracts, experiments).

## Fantasy
You are the director of a private breeding and research facility. Your test subjects live in a small colony you keep alive, productive, and (mostly) unharmed. You answer to a funder who wants specific results by specific dates. Tone: dark comedy - corporate euphemisms, absurd memos, subjects with personalities.

## Core loop (about 30 seconds)
1. Observe: check subject needs, resources, and the funder goal deadline.
2. Assign: put subjects on jobs or in rooms; pick breeding pairs.
3. Resolve: time ticks, resources and stats change, offspring are born, events fire.
4. Decide: answer events, run or skip experiments, spend funds on upgrades.
5. Repeat, with rising demands.

## Time

- 1 game day = 4 seconds at speed 1. Speeds: 0 (pause), 1, 2, 4. Everything can be done while paused.
- A level is designed for 5-7 minutes at speed 1, about 70-105 game days.
- Deadlines are computed, not guessed: window = ceil(T_min x (1 + margin)).
- **T_min** is the first day (counted from the goal becoming active) by which perfect play from the level's start stock, with enough funds and no random events, meets the count with at least 90% probability. Perfect play may use any upgrade or catalog purchase the goal allows.
- The margin shrinks with the level: L1 100%, L2 80%, L3 60%, L4 45%, L5 35%, L6 25%, L7 20%.

## Pillars

Anything that does not serve one of these is cut.
1. **Needs** - subjects have food, health, morale, stress. Neglect has visible consequences.
2. **Experiments** - risk/reward actions that earn funds and results but cost subjects' wellbeing.
3. **Oversight** - the funder sets goals with deadlines and sends welfare inspections. The welfare ruleset grows with each level. Cutting corners works until it does not.
4. **Breeding** - subjects carry genes; offspring inherit by Mendelian rules; funder goals demand specific genotypes or phenotypes in specific numbers.

## Species and progression
- Start: fruit flies (Drosophila). Short generation time, cheap, large cohorts, teaches Mendel with few loci.
- (ASSUME) Ladder: flies -> mice -> rats -> rabbits or zebrafish. Each tier has longer generation time, higher cost, smaller litters, individually tracked subjects, stricter welfare rules, and bigger payouts.
- (ASSUME) New species unlock by level (clearing the funder goal chain earns trust). Funds buy upgrades inside a level: cage capacity, breeding speed, rooms.
- Each run is a ladder of 4-6 levels, about 5-8 minutes each.

## Breeding and genetics
- Each subject has 2-4 loci (ASSUME), two alleles each. Alleles are dominant or recessive. Phenotype is derived from genotype.
- Offspring get one random allele from each parent per locus (Mendel). The player sees a Punnett preview for a chosen pairing; reading it is the core skill.
- (ASSUME) Phenotypes map to gameplay: eye colour (goal marker), hardiness (health), docility (stress), fertility (litter size). Recessive defect alleles cause inbreeding risk, so narrow gene pools are punished.
- Flies are tracked as cohorts: a count per genotype, no names, offspring drawn by expected ratios with sampling noise. Higher species are individuals with explicit genotypes.
- (ASSUME) The player picks breeding pairs or cohorts; no auto-breeding.
- v1: 2 traits, 1 locus each, complete dominance. Later: incomplete dominance, linked loci, mutation events.

## Funder goals
- A goal is {deliverable, count, deadline}. Deliverable types: any subjects, subjects with a phenotype, true-breeding line of a genotype.
- Example ladder: L1 "100 flies by day 20". L2 "40 white-eyed flies by day 25". L3 "30 docile mice by day 30".
- Hit the goal: payout and trust. Miss it: funds and trust penalty; missing too many ends the run.

## Welfare rules
- The ruleset is cumulative; each inspection checks every active rule.
- (ASSUME) Ramp: L1 food and water only. L2 max density per cage. L3 enrichment and a stress cap. L4 cull limits and a cap on defect-carrying litters. L5 ethics-review paperwork costs time and funds.
- Core tension: deadline pressure pushes toward overcrowding and inbreeding; welfare rules punish exactly that.
- Moral consequence is both systemic (inspections, trust, morale) and delivered as puns in the funder's messages.

## Win / lose
- Lose: all subjects dead, or funds below zero past a grace period, or a failed welfare inspection, or too many missed funder goals (ASSUME).
- Win: reach the goal(s) set by the funder; clearing the final level's goal ends the run. No endless mode in v1.
- Each run is short (20-40 min) and restartable.

## Resources
- Food: consumed per subject per tick.
- Funds: earned from experiments and goal payouts, spent on rooms and upgrades.
- Results: a score from experiments, feeding goal progress where relevant.
- Genetic stock: the lines and strains you currently hold.
- Capacity: cage and room space, limits cohort and population size.

## Subjects
- Subjects are numbers by default. Names are an upgrade that raises morale.
- Flies (cohorts): count per genotype, shared stats, never named.
- Higher species (individuals): number (name once upgraded), 3 stats (health, morale, stress), genotype and phenotype, 1-2 traits (e.g. Stubborn, Curious) that modify jobs, events, or relationships. Subjects can die. Death matters to morale of the rest.

## Scope
**v1 (vertical slice):** flies only, food + funds, 1 room, cages, 1 job, 1 breeding trait, 1 funder goal with deadline, 1-2 welfare rules, 3 random events, starvation lose condition. Already built: starvation only.
**v1 full:** 2-3 species, about 6 levels, 4-6 traits, 3-4 rooms, experiments, data-driven events (about 30), funder goals and inspections, save/export.

## Non-goals
Multiplayer, accounts, backend, art pipeline (text/DOM UI only), mobile-first layout, endless mode, localization, full real-genetics fidelity (linkage maps, polygenic traits).

## Open questions
- Real-time ticks or pausable with speed controls? (Pause + speed assumed.)
- Can the player cull subjects, and is it penalised?
- Are species unlocked by level only, or can they also be bought early?
- How is a failed goal handled: retry the level, or lose trust and move on?
