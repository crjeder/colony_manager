# Colony Manager - Design

## Story
You are the colony manager of a private breeding and research facility. Your test subjects live in a small colony you keep alive, productive, and (mostly) unharmed. You answer to a funder who wants specific results by specific dates. Tone: dark comedy - corporate euphemisms, absurd memos, subjects with personalities. Those are one form of punishment. The other is systemic. Cohorts are numbered, higher animals are individually named, but naming is a upgrade which is good for morale.
Species are unlocked by level. A fialed golal means lost trust but the game moves on.

## Characters
- Colony Manager (player)
- Funder (sets goals, provides funds, sends e-mails)
- Animal Keeper (upgrade, takes care of a **needs** of animals in **one** room)
- Mad Scientist (screws up everything)
- Lazy Co-Worker (makes player's tasks slower)
- Bureaucrat (demands silly paperwork)
- Inspector (spot-checks and therefore slows down work)

## Core loop (about 30 seconds)
0. Manual chores: feed animals and clean cages
1. Observe: check subject needs, resources, and the funder goal deadline.
2. Assign: put subjects on jobs or in rooms; pick breeding pairs.
3. Resolve: time ticks, resources and stats change, offspring are born, events fire.
4. Decide: answer events, run or skip experiments, spend funds on upgrades.
5. Repeat, with rising demands.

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


## Funder goals
- A goal is {deliverable, count, deadline}. Deliverable types: any subjects, subjects with a phenotype, true-breeding line of a genotype.
- Example ladder: L1 "100 flies by day 20". L2 "40 white-eyed flies by day 25". L3 "30 docile mice by day 30".
- Hit the goal: payout and trust. Miss it: funds and trust penalty; missing too many ends the run.

## Welfare rules
- The ruleset is cumulative; each inspection checks every active rule.
- Ramp:
-- food and water
-- cleanness of cage
-- max density per cage
-- enrichment and a stress: high stress can lead to unwanted behavior -> event
-- male rivalry: punished by fight injuries if lasts to long -> event
-- cull limits and a cap on defect-carrying litters.
-- ethics-review paperwork costs time and funds.
- Core tension: deadline pressure pushes toward overcrowding and inbreeding; welfare rules punish exactly that.
- Moral consequence is systemic (inspections, trust, morale), or narrated judgment by funder.
- Culling is possible but penalised. Penalties start with 0 and raise by species. Selling animals to other researchers is an other option. There will be an internal marketplace from level 2 on as buyable upgrade.

## Win / lose
- Lose: all subjects dead, or funds below zero past a grace period, or a failed welfare inspection, or too many missed funder goals.
- Win: clear the final level's funder goal. No endless mode in v1.
- Each run is short (20-40 min) and restartable.

## Resources
- Food & Water: consumed per subject per tick.
- Funds: earned from subjects delivered to experiments and goal payouts, spent on rooms and upgrades.
- Results: a score from experiments, feeding goal progress where relevant.
- Genetic stock: the lines and strains you currently hold.
- Capacity: cage and room space, limits cohort and population size.
- Bedding and toys

## Subjects
- Flies (cohorts): count per genotype, shared stats, no names.
- Higher species (individuals): name, 3 stats (health, morale, stress), genotype and phenotype, 1-2 traits (e.g. Stubborn, Curious) that modify jobs, events, or relationships. Subjects can die. Death matters to morale of the rest.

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
- more cages
- more racks
- more Animal housing rooms
- animal keeper -> care for basic needs, paied per rack
- "edward river" catalog -> enables buying subjects
- internal market -> sell subjects
- animal db -> list view of animals
- freezer -> can store embryos, ovule, sperm
- gene sequencing equipment -> cheaper and faster gene tests

## Levels

### 0. Intro

- Application accepted
- Job as animal keeper

### 1. Fruit Flies

- need 100 by end of week. if not reached by end of week decreasing returns (100 go away at end of week or when 102 are reached. rest is carried over)
- need 100 more in 3 days (not doable. buy them from vendor catalog. first buy a vendor catalog. vendor name "edward river")
- need 500 in two weeks (buy more cages, potentially more flies to top up males or females for optimal proportion)
- promotion to colony manager, funder presents sash for "job well done"

### 2. Mice

- need 10 albinos within 12 weeks

## Scope

**v1 (vertical slice):** flies only, food + funds, 1 room, no breeding trait, 1 funder goal with deadline, no welfare rules, 1 random event, starvation lose condition.
**v1 full:** 2-3 species, about 6 levels, 4-6 traits, 3-4 rooms, experiments, data-driven events (about 30), funder goals and inspections, save/export.

## Setting

Tree rooms:
- Office
- Lab
- animal housing room
The rooms are in a row, in the order above connected by doors. Office an lab exist once, animal housing rooms can be added

### Office
Organisational tasks are performed here. There is a desk with laptop. The "edward river" catalog, internal market and animal db upgrades show up as an menu entry on the laptop (80's style: numbered list, enter number to choose). The optional freezer is placed here, too.

### Lab
houses the gene sequencer and other equipment for experiments. experiments are conducted here.

### Animal housing room
Here do the anmails live in their cages. Cages are stacked to form racks. Cages have a maximum animal capacity and the maximum number of cages in a rack depends on species (space needs). A room can hold a maxium 6 racks.
The room is has the optimal livin conditions for the respective species and genetic condition, e. g. relatively dark for albino etc.

## Technology

Playable in the Browser, point and click Sierra Adventures style. The games speed can be controlled by the user (speed = 0 is paused)

## Non-goals

Multiplayer, accounts, backend, art pipeline (text/DOM UI only), mobile-first layout, endless mode, localization, full real-genetics fidelity (linkage maps, polygenic traits).

## Similar Games

https://store.steampowered.com/app/4435150/Rat_Overflow
