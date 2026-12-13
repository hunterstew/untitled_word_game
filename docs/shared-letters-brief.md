# Shared Letters --- Game Design & MVP Build Brief

**Purpose:** Product and gameplay specification for Shared Letters (MVP
and post-MVP idea backlog).

**Status:** This document separates requirements for the first MVP from
ideas that are explicitly out of scope or optional. Treat the MVP
requirements as decisions. Do not silently promote optional ideas into
requirements. Implementation agents may ask technical questions about
architecture, framework, hosting, database, authentication, deployment,
and platform strategy. They should not repeatedly ask to re-decide the
non-technical game requirements already specified here.

**Canonical location:** this file in the GitHub repo (`docs/shared-letters-brief.md`).

------------------------------------------------------------------------

# 1. Product Vision

Shared Letters is a multiplayer, simultaneous word-finding game inspired
by NYT Spelling Bee. Everyone receives the exact same pool of letters
and independently tries to find as many valid words as possible before
the round timer expires.

The core appeal is two-part:

1.  **The puzzle:** Players race to find words from the same shared
    letters.
2.  **The reveal:** After the round, everyone sees what everyone else
    found, including shared and unique discoveries.

The game should be: - Very easy to understand and quick to start. -
Competitive but casual and social. - Suitable for friends and family,
including people who are not serious word-game players. - Replayable
without making every round feel like a completely different game. -
Focused on finding words, not complicated strategy, bookkeeping, or
turn-taking. - Fair: all players in a round receive identical letters
and rules.

The experience should work well for small groups, particularly 2--4
players, while not unnecessarily preventing larger groups.

## Core design principle

**Keep the basic activity consistent; create variety through occasional,
clearly explained round twists.**

Players should always understand the basic task: look at the shared
letters, find words, submit them, and compare discoveries. Modifiers can
change the challenge, but should not make the game feel like a new
ruleset every round.

------------------------------------------------------------------------

# 2. MVP: Required Game Experience

The following describes the non-technical product requirements for the
first usable version. These are requirements, not brainstorming
suggestions.

## 2.1 Basic round loop

Every round must follow this sequence:

1.  **Create or prepare a round.** The game selects the letters and the
    active rules for that round.
2.  **Show the challenge.** Every player sees the same letters, timer,
    and round rules.
3.  **Start the timer.** All players begin playing the same round at the
    same time.
4.  **Find and submit words.** Players independently enter words
    throughout the round.
5.  **Validate and score immediately.** Each submission is checked.
    Valid words are added to that player's list and score immediately.
    Invalid submissions are rejected with feedback.
6.  **End the round.** When the timer expires, players can no longer
    submit words.
7.  **Reveal results.** Everyone can see every player's submitted words
    and scores.
8.  **Review together.** Players can stay on the results screen and
    discuss the round for as long as they want.
9.  **Ready up.** Each player indicates when they are ready. The next
    round starts only when all players are ready.

The results/reveal phase must not have a countdown that forces players
onward. The group controls when to continue.

## 2.2 Shared letters and fairness

-   Every player in a round receives the exact same letters.
-   The letters are drawn once for the round and shared with all
    players.
-   The letter pool is a multiset: if a letter appears twice, a word may
    use it twice; if it appears once, a word may use it only once.
-   A submitted word must be constructible from the available letter
    counts.
-   Players do not take turns and do not compete to claim or physically
    use letters.
-   Each player independently finds words from the same information.

For the MVP, use a simple, understandable letter-count rule. Do not add
a special no-repeated-letters rule unless it is later introduced as an
optional modifier.

## 2.3 Word submission

Word entry must be live, not a list submitted at the end.

For each player: - Provide a clear word-entry field and submit action. -
A player can submit multiple words during the timed round. - Validate
each word immediately. - A valid word is immediately added to that
player's personal word list. - Award its points immediately and update
the player's live round total. - Prevent the same player from scoring
the same word more than once in a round. - Reject invalid words without
awarding points.

At minimum, reject submissions that: - Are not in the accepted
dictionary. - Cannot be made from the available letters and their
counts. - Do not satisfy the active round's required rules. - Have
already been submitted by that player.

Give useful, immediate feedback when a word is rejected. Feedback should
distinguish the reason where practical (for example, not in dictionary,
unavailable letter/count, does not meet round rule, already submitted).

Do not reveal whether another player has submitted a particular word
during the active round.

## 2.4 Information visible during a round

Each player must be able to see: - The shared letters. - The current
round's requirements and scoring rules. - The remaining time. - Their
own submitted words. - Points awarded for each of their words. - Their
own current round score.

**Other players' word lists must remain hidden until the timer
expires.** This is important: seeing opponents' words would influence
what a player tries to find.

Whether opponents' live total scores are visible is not required for the
MVP. Default to hiding opponents' live scores unless there is a
compelling product reason to expose them; do not expose their words.

## 2.5 Reveal and results

When the timer ends: - Stop accepting submissions. - Show every player's
complete word list. - Show each player's round score and number of valid
words. - Make it easy to compare the words players found. - Keep the
results visible until everyone is ready to continue.

The reveal is a core part of the game, not an afterthought. Prioritize
showing the actual discoveries, not just announcing a winner.

At minimum, make it possible to identify: - Words found by multiple
players. - Words found by only one player. - The longest word(s). - The
highest-scoring word(s), if scoring makes that distinction meaningful.

The MVP does not need elaborate animations, achievements, or complex
result filters. A clear, readable comparison is more important.

## 2.6 Ready-up and next round

-   Each player has a clear Ready/Continue action on the results screen.
-   Show which players are ready.
-   Do not begin the next round until all players have readied up.
-   Once everyone is ready, start the next round with a new letter pool
    and the selected round rules.

## 2.7 Solo play and multiplayer play

The game must support **both solo play and multiplayer play**. Solo play is not merely a developer testing tool; it should be a legitimate way to enjoy the game by yourself.

### Solo play

- A player can start a game immediately without creating or joining a room.
- The solo player receives a letter pool and plays the same timed word-finding round.
- The same word validation, letter-use rules, timer, and scoring rules apply.
- At the end of the round, the player sees their words, score, and round results.
- The player can start another round and continue playing alone.
- Solo play should be useful both for testing during development and for someone who simply wants to play by themselves.

There is no need to simulate opponents or invent fake player scores for the MVP. A clean solo experience is sufficient.

### Multiplayer play

- A player can separately choose to create a multiplayer room.
- Other people join that room using a room code or shareable invitation.
- Everyone in the room plays the same shared round from their own device.
- Multiplayer uses the same underlying game rules as solo play, with synchronized room state, hidden opponent word lists during the round, shared reveal, and group ready-up.

The intended experience is that a player can choose **Play Solo** or **Play with Friends**. Solo play should not require a room, account, or another person unless the chosen technical architecture makes one of those unavoidable; if so, explain the trade-off and ask before imposing that requirement.

------------------------------------------------------------------------

# 3. MVP Default Rules

Use the following as the initial playable baseline. These defaults are
intentionally simple and can be tuned after playtesting.

  -----------------------------------------------------------------------
  Rule                                MVP default
  ----------------------------------- -----------------------------------
  Round timer                         90 seconds

  Number of letters                   7 or 8

  Word length                         3 or more letters

  Letter usage                        Cannot use a letter more times than
                                      it appears in the pool

  Base scoring                        Length-based scoring

  Extra requirement                   None in the basic/base round

  Opponent word lists                 Hidden until the round ends

  Opponent live scores                Hidden by default

  Results screen                      Remains until everyone readies up

  Game length                         Allow multiple consecutive rounds;
                                      do not require a fixed match length
                                      for the basic MVP
  -----------------------------------------------------------------------

### Scoring (NYT Spelling Bee rules)

**Decided (2026-12-12):** Match NYT / wordly Spelly Bee scoring:

- 4-letter word → **1** point
- Longer word → **1 point per letter** (5→5, 6→6, …)
- **Pangram** (uses every tile under the active letter-reuse rule) → **+7**
  bonus on top of the word’s base points

Min word length is 4 (aligned with the Bee-style dictionary).

### Letter generation

The game needs a letter-generation approach that produces playable
rounds rather than purely uniform random strings. The distribution
should create a reasonable mix of vowels and consonants and avoid
routinely generating unusable pools.

The exact letter frequencies and generation algorithm are
technical/implementation choices, but the product requirement is that
generated rounds should generally offer a worthwhile set of words. Avoid
a pool that is obviously broken or has almost no valid words.

### Dictionary and word policy

**Decided (2026-12-12):** Build our own lists with `tools/build_words.py`,
adapted from [jakeshake/wordly](https://github.com/jakeshake/wordly)’s
Spelly Bee pipeline (MIT) — same automatic sources/filters, not hand weeding:

- Base ENABLE → filter with wordfreq, SCOWL, lemminflect, NYT Bee
  accept/reject archives, blocklists.
- **No letter S.** Length ≥ 4. Unique-letter cap **10** (Bee uses 7; we
  raised it so 6–10 tile pools work for strict and free-repeat).
- **Answers** → `public/dictionary.txt`. **Seeds** → `public/seed-words.txt`.
- **Strict:** seed `length === N`. **Free-repeat:** seed
  `uniqueLetters === N`. Filter at game time from one seed file.

Do not silently widen back to raw ENABLE without an explicit decision.

------------------------------------------------------------------------

# 4. Simplified Base Game: The First Version to Make Fun

Before building a large modifier system, implement and test the simplest
complete game. The base game must support both solo and multiplayer.

### Solo

1. Select **Play Solo**; no room creation or invitation is needed.
2. Start a round immediately with 7–8 letters and a 90-second timer.
3. Submit as many valid words of at least 3 letters as possible.
4. Words are immediately validated and scored using the default length
   table.
5. See your own words and live score while the round is active.
6. When time expires, see your round results.
7. Start another solo round whenever you want.

Solo mode is a real way to enjoy the game, not just a developer testing
screen. It does not need bots or simulated opponents for the MVP.

### Multiplayer

1. Select **Play with Friends**, then create a room or join one.
2. Everyone in the room sees the same 7–8 letters and has 90 seconds.
3. Players submit as many valid words of at least 3 letters as they can.
4. Words are immediately validated and scored using the default length
   table.
5. Players see only their own words and score while the round is active.
6. When time expires, everyone's word lists and scores are revealed.
7. Players compare their discoveries and ready up.
8. The next round begins with a new shared letter pool.

There are no mandatory twists, special restrictions, alternate scoring
methods, wild tiles, or bonus cards in this simplified base game.

**This simple loop is the foundation.** It must be playable and
enjoyable in solo mode, and synchronized and enjoyable in multiplayer,
before optional mechanics are added. Do not delay a playable version
in order to build the full modifier system.

The solo and multiplayer experiences should use the same underlying
word validation, letter-use rules, timer behavior, and base scoring.

------------------------------------------------------------------------

# 5. MVP Build Milestones for Claude Code

Build in milestones. Keep the app runnable at the end of each milestone.
Do not attempt to implement every feature in one large step.

Claude Code should first inspect the existing repository (if any),
summarize its current state, and ask only the technical questions needed
to make sound implementation choices. If starting from an empty project,
ask about preferred stack/platform/deployment only when the answer
materially affects the build. The user is open to technical questions;
game rules in this document should be treated as the current product
specification.

## Milestone 0 --- Project and technical decisions

**Goal:** Establish the implementation approach without changing the
game design.

Tasks: - Inspect the repository and existing code, if present. -
Identify whether this is an existing app or a new project. - Ask the
user about essential technical choices that cannot safely be inferred:
framework/stack, hosting/deployment, realtime service or backend,
persistence needs, and whether the initial target is responsive web,
installable PWA, or a native mobile app. - Recommend a practical
approach if the user has no preference. - Propose a concise architecture
and milestone plan before substantial implementation. - Keep game rules
aligned with this document; do not ask the user to choose between
already specified MVP behaviors.

**Done when:** The technical approach is agreed and the project can be
started.

## Milestone 1 --- Solo game engine and playable round

**Goal:** Build a genuinely playable solo mode first, so the game can be
tested and enjoyed without setting up a multiplayer room.

Tasks: - Implement shared letter-pool generation. - Implement
letter-count validation. - Implement dictionary validation using a
consistent word list. - Implement duplicate-submission prevention. -
Implement the 90-second timer and round lifecycle. - Implement the
default length-based scoring table. - Build a basic interface showing
letters, timer, word entry, submitted words, and live score. - End the
round automatically and prevent late submissions.

**Done when:** One person can play a complete round from start to
finish, with valid words accepted, invalid words rejected, and scoring
correct.

## Milestone 2 --- Solo results and repeatable rounds

**Goal:** Complete the full standalone solo-game loop.

Tasks:
- Build the solo results screen.
- Show the player's submitted words, word count, and score.
- Show useful solo results, such as longest word and highest-scoring word.
- Add a Continue action for solo play.
- Allow the player to start another solo round with a fresh letter pool.
- Keep the results screen visible until the player chooses to continue.
- Make solo play accessible directly from the app's main entry point, without room creation.

**Done when:** A player can open the app, start solo play immediately, complete multiple rounds, review results, and continue without creating or joining a room.

## Milestone 3 --- Multiplayer rooms and synchronized rounds

**Goal:** Add room-based multiplayer alongside the already-working solo mode, letting multiple people play the same round from separate devices.

Tasks: - Create rooms. - Join rooms using a room code or invitation. -
Display room participants. - Synchronize the shared letter pool and
round rules. - Synchronize round start and end state and timer. - Keep
each player's word list private during the active round. - Ensure
submissions are associated with the correct player and round. - Reveal
all word lists and scores to all players only after the timer ends. -
Implement ready-up for all players; begin the next round only when
everyone is ready. - Handle refresh/rejoin and temporary disconnects
reasonably.

**Done when:** At least two players on separate devices can join a room,
play the same round simultaneously, see only their own words during
play, then see everyone's words and scores after the round, ready up,
and start another round.

## Milestone 4 --- MVP usability and reliability

**Goal:** Make the base game comfortable for real people to use.

Tasks: - Make the interface responsive and usable on phone and desktop
screen sizes. - Make word entry quick and convenient on mobile
(including sensible keyboard behavior). - Clearly display the letters,
round rules, timer, score, and submission feedback. - Make invalid-word
feedback understandable without being disruptive. - Prevent duplicate or
late submissions and inconsistent scoring. - Handle common network
delays and reconnect scenarios. - Add sensible empty, loading,
room-full/error, and disconnected states. - Test multiple rounds and
multiple players, including simultaneous submissions. - Verify that all
players receive exactly the same letters and rules. - Verify that no
opponent word list is exposed before reveal.

**Done when:** A small group can play several rounds on phones and
desktop without needing developer intervention.

## MVP completion criteria

The MVP is complete when:

- A user can start and enjoy a solo game without creating or joining a room.
- Solo play supports multiple consecutive rounds with the same core rules, timer, validation, scoring, and results flow.
- A user can create a multiplayer room and others can join it.
- At least two players can play together on separate devices.
- Every player receives identical letters and rules for each round.
- The default base game works without modifiers.
- Words are submitted live and validated immediately.
- Valid words score correctly; invalid and duplicate words do not score.
- Players see their own words and score during play, but not opponents' word lists.
- The timer ends the round consistently for everyone.
- The reveal shows all players' words and scores.
- Players can remain on the results screen until everyone is ready.
- A new multiplayer round can start and the group can repeat the loop.
- The experience is usable on mobile and desktop.

------------------------------------------------------------------------

# 6. Optional Add-ons: Round Variety and Modifiers

These ideas are deliberately **not required for the first MVP**. They
are a backlog of possible features to add after the simplified base game
is working and has been playtested.

The guiding idea is to keep the core activity familiar while allowing
rounds to feel different. Variety should come from a small number of
clearly communicated twists, not from making every round a completely
new game.

## 6.1 Suggested modifier structure

A possible structure has three slots:

### A. The Round --- setup

Determines the basic challenge. Examples: - 6, 7, 8, 9, or 10 letters. -
Different timer duration. - Different vowel/consonant distribution.

### B. The Twist --- word requirement or opportunity

Usually one active twist. Examples: - Every word must contain the first
letter drawn. - Every word must start with a specified letter. - Every
word must end with a specified letter. - Every word must contain a
designated letter. - Every word must contain two designated letters. -
Only words of an exact length count. - Only words above a minimum length
count. - No repeated letters within a word. - Every word must use all
available letters. - A wild tile is available. - No extra restriction (a
normal round).

### C. The Bonus --- scoring adjustment

Optional or variable. Examples: - Double points for words containing a
particular letter. - Extra points for using the first letter drawn. -
Extra points for words above a certain length. - Bonus for the longest
word. - Bonus for words using all available letters. - Bonus for words
containing multiple bonus letters. - Unique words earn a small bonus. -
Most words earns an additional bonus. - **First to find a word is the
only one who scores it** (race / claim; multiplayer). - No bonus this
round.

The three-slot concept is an organizational idea, not a requirement that
every round have three modifiers. A reasonable starting point for a
later modifier-enabled version is **one requirement/twist and zero or
one scoring bonus per round**.

## 6.2 Keep variety accessible

A good mix could include: - Normal rounds. - Opportunity rounds (wild
tile, double points for a letter, long-word bonus). - Restriction rounds
(must contain a letter, must start with a letter, no repeated
letters). - Special scoring rounds.

Avoid making every round restrictive. Too many constraints can make
casual players feel as if they are taking a vocabulary test. Mix
restrictions with positive opportunities.

Round rules should be concise enough that players can understand them at
a glance, ideally in a few seconds.

## 6.3 Keep the timer and letter count relatively stable at first

A proposed direction for the first modifier-enabled version: - Timer: 90
seconds for most rounds. - Letters: usually 7 or 8, occasionally 6 or
9. - Most of the variation comes from the twist and bonus rather than
changing every parameter.

Time and letter-count changes can be introduced later or made relatively
uncommon. Predictable timing and letter counts help players develop a
rhythm and compare performance.

## 6.4 Alternate scoring systems

These are possible special-round scoring methods, not the default MVP
scoring.

**Total words** - Every valid word is worth 1 point.

**Scrabble-style letter values** - Each letter has an assigned value. -
A word's base score is the sum of its letter values. - Could be used as
an occasional change of pace rather than every round.

**Length-based scoring** - The default MVP system: longer words earn
more points.

**Long words** - Only words above a chosen length score, or long words
receive a substantial bonus.

**Fixed points plus bonuses** - Each valid word earns a base amount,
with extra points for length or other conditions.

**Unique-word scoring** - Unique words receive a small bonus. - A
dedicated special round could make uniqueness more important. - A round
where only unique words score is a more radical variant and should be
tested carefully.

**First-claimer / race scoring (multiplayer)** - The first player to
submit a given valid word is the **only** one who scores it; later
finders get no points for that word (reject as already claimed, or
accept silently with 0 — TBD). Turns the round into a live race for
coverage rather than parallel identical lists. Needs server-side claim
order; reveal should show who claimed each word. Distinct from
end-of-round “unique words only” scoring (which ignores timing and only
cares who ended up alone on a word).

Uniqueness is particularly interesting during the reveal, even when it
does not affect the score. Avoid making an obscure short word worth
disproportionately more than an impressive long word merely because it
was unique.

## 6.5 Additional optional ideas

-   Wild tiles.
-   Special vowel/consonant distributions.
-   Rare-letter bonuses.
-   Letter-specific restrictions.
-   Difficulty modifiers.
-   Milestone achievements.
-   Round-specific challenges.
-   Most-words or longest-word awards.
-   Filters on the reveal screen for unique and shared words.
-   Tap a word to see which players found it.
-   Cumulative match scoring or a fixed number of rounds.
-   Casual play without an overall winner.
-   Customizable modifier pools.
-   Classic mode (predictable rules, one simple modifier, consistent
    scoring).
-   Variety mode (multiple modifiers, alternate scoring, unusual
    challenges).

Do not build all of these just because they are listed. Add them
selectively based on playtesting and user direction.

## 6.6 Future ideas backlog (captured from playtesting notes)

These are explicitly **post-MVP brainstorming**, not requirements. Keep
them here so they are not forgotten; do not implement unless directed.

### Solo mode variations

-   **Time bonus per word:** In a solo variant, each valid word found
    adds extra seconds to the timer (amount TBD — flat per word, or
    scaled by length/score). Turns the round into a sustain/combo feel
    rather than a fixed 90-second race. Multiplayer implications need
    care (shared clock vs per-player clocks); likely solo-first.

### Information / “grid” aids for normal play

Open design space: give players a lightweight map of the solution space
without spoiling the words themselves.

-   **Starting-letter grid (1-letter):** At round start, show a compact
    grid/summary of how many valid words begin with each letter (e.g.
    A: 4, B: 0, C: 7…). Presentation TBD — chip row, small table, or
    letter tiles with counts. Helps players know where to dig.
-   **Two-letter prefix grid:** Same idea at bigram granularity (e.g.
    CA: 3, ST: 5). Richer hint; denser UI; may only fit after a first
    letter is chosen or on a secondary panel.
-   **Progressive unlock / reveal:** Instead of full grid at t=0,
    unlock halfway through the round, or unlock more detail over time
    (counts only → counts + length histogram → maybe longest-word
    length). Could also unlock on milestones (N words found, score
    threshold).
-   **Length info along the way:** Reveal distribution of word lengths
    among remaining (or all) solutions as the round progresses — e.g.
    “3 left of length 6+” — without naming the words.

Open questions for later: Does the grid show *remaining* unfound words
or the full solution census? Is it solo-only or visible to everyone in
multiplayer (fairness: same info for all)? How much UI space is worth
spending during a timed round?

### Team and co-op modes

Some groups want sides; others want everyone pulling together. Both fit
the existing room loop (same letters, timed round, reveal) with
relatively light changes — mostly lobby assignment + how scores/words
aggregate. Explicitly **post-MVP**; free-for-all remains the default.

#### Team vs team (2v2 / 3v3 / 4v4)

-   Host (or lobby) splits the room into two equal teams (room size 4, 6,
    or 8). Odd sizes sit out or wait for balance.
-   Same letter pool and timer for everyone; submissions stay private
    until reveal (same as FFA) unless we later choose live team chat.
-   **Team score** = sum of members’ points (or union of unique words
    found by anyone on the team — pick one; union emphasizes coverage,
    sum rewards parallel finding).
-   Results: team totals first, then per-player contribution; word list
    can tint by which team(s) found a word (both / A only / B only /
    nobody) instead of per-player bars when the room is large.
-   Rematch / ready-up unchanged; teams can reshuffle in lobby between
    rounds.

#### Pure co-op (2–8 players)

-   Whole room is one side against the puzzle (or against a soft target:
    % of max score, all pangrams, clear the board).
-   **Shared progress:** a word found by anyone counts for the group
    once (unique-union scoring). Individual scoreboards optional as
    contribution vanity, not win/loss.
-   Reveal emphasizes coverage: what the group got vs what nobody found;
    celebrate “cleared” milestones rather than a single winner.
-   Fits friends/family who dislike direct competition.

#### Implementation sketch (when directed)

Likely small relative to current PartyKit room:

1.  Lobby: mode select (`ffa` | `teams` | `coop`) + team seats if teams.
2.  Server: tag each player with `teamId` (or `null` for coop/FFA);
    on results, aggregate `foundBy` into team/coop unions and totals.
3.  UI: ranking boards swap to team/coop summaries; word coloring keyed
    off team (or “group found” vs missed) instead of per-player.

Do not build until asked; keep FFA as the shipped multiplayer path.

### Open vs private rooms + late join (shipped)

Free on PartyKit — no extra paid infra.

-   **Private (default):** join by code only; not listed.
-   **Open:** host opts in; Join shows a live list of open rooms (waiting /
    in round / between rounds) **and** still accepts a code.
-   **Late join:** allowed during play or results. Mid-round joiners
    spectate (see letters/timer, cannot submit) and play starting the
    next round so the host does not need a new room to add someone.

------------------------------------------------------------------------

# 7. Possible Round-Generation Approaches

These are alternative designs to explore after the base game works.

## Option A --- Fully modified rounds

Each round selects a combination of setup, requirement, and scoring
modifiers.

Potential benefit: maximum variety.

Potential risk: random combinations can be awkward, unbalanced, or
impossible. For example, a very short timer combined with a small letter
pool and a strict long-word requirement may produce a frustrating round.

## Option B --- Baseline rules plus modifiers

Start from a stable baseline (for example, 90 seconds, 7--8 letters,
standard scoring) and apply one or two modifiers.

Potential benefit: players always understand the basic game and only
need to learn the changes.

Potential risk: the game may feel repetitive if the modifier pool is too
small.

## Option C --- Progressive rounds

Increase time or letter count on a predetermined schedule, potentially
introducing new scoring or requirement rules as the game progresses.

Potential benefit: players ease into the game and face increasing
difficulty.

Potential risk: less surprise and variety.

## Current design direction

There is an interest in having variety in every round, but the preferred
balance is **a consistent core with rotating, simple modifiers**. Two
active modifiers should be a target for some rounds, not a mandatory
rule. Do not randomize every possible parameter independently. Curate
combinations and account for difficulty.

------------------------------------------------------------------------

# 8. Important Design Guardrails

These principles should guide implementation and future feature
decisions.

1.  **Same opportunity:** Everyone in a round gets identical letters and
    rules.
2.  **Consistent core:** The basic loop should remain recognizable even
    when modifiers change.
3.  **Immediate feedback:** Word validation and scoring happen when a
    word is submitted.
4.  **Hidden opponent words:** Never expose opponents' submitted word
    lists before the round ends.
5.  **Simple scoring:** Avoid unnecessary arithmetic and bookkeeping.
6.  **The reveal matters:** Comparing discoveries is a central part of
    the fun.
7.  **No forced results timeout:** Let players discuss before
    continuing.
8.  **Fair letter use:** A word cannot consume more copies of a letter
    than the pool provides, unless a future explicit modifier says
    otherwise.
9.  **Curated variety:** Do not create impossible or obviously
    unbalanced modifier combinations.
10. **Do not overbuild:** Prove the simple game is fun before investing
    in a large modifier library, multiple modes, achievements, or
    elaborate presentation.

------------------------------------------------------------------------

# 9. Open Decisions Claude Code May Need to Ask

The following are genuinely unresolved. Ask the user when a decision is
necessary for implementation; otherwise choose a reversible, clearly
documented default and keep moving.

## Technical questions

-   What framework and language should be used?
-   Should the first release be a responsive website, installable PWA,
    native mobile app, or web-first with a path to mobile?
-   What backend/realtime technology should synchronize rooms and
    timers?
-   Where should the app be hosted?
-   Is persistent user accounts/history needed, or should MVP play be
    room-based and lightweight?
-   What deployment workflow does the user prefer?

## Product questions that may affect implementation

-   Which dictionary should be used?
-   What is the exact policy for proper nouns, abbreviations, plurals,
    and obscure words?
-   Should players be allowed to voluntarily finish/lock their own round
    early? The basic requirement is that the shared timer ends the round
    for everyone.
-   Should the game support spectators?
-   What is the desired maximum room size?
-   Should room state survive a server restart, or is temporary
    room-based play sufficient for the first version?

Do not block the first playable prototype on decisions that can safely
be deferred. Present recommendations and explain trade-offs when asking.

------------------------------------------------------------------------

# 10. Instructions to Claude Code

Work as an implementation partner, not as a game designer who is free to
reinterpret the brief.

1.  Read this document before making changes.
2.  Inspect the existing repository before assuming it is empty or
    choosing a stack.
3.  Separate product requirements from optional ideas. The MVP sections
    are the source of truth for the first release.
4.  Ask the user technical questions when needed. Do not ask the user to
    re-confirm requirements that are already explicit here.
5.  If a product ambiguity blocks implementation, ask one focused
    question and explain why it matters. If it does not block
    implementation, use a sensible reversible default and document it.
6.  Implement one milestone at a time. At the end of each milestone,
    summarize what works, what was tested, and what remains.
7.  Keep the project runnable. Avoid large unverified rewrites.
8.  Add automated tests for letter-count validation, dictionary/word
    validation, duplicate submissions, scoring, round timing/state
    transitions, and multiplayer visibility rules where practical.
9.  Treat the server/backend as authoritative for shared round state,
    timer deadlines, and scoring in multiplayer. Do not rely on each
    device's local clock or client-side score as the source of truth.
10. Ensure opponents' word lists cannot be retrieved by other players
    before the reveal, not merely hidden visually in the interface.
11. Do not implement optional modifiers, alternate modes, achievements,
    or elaborate extras before the base MVP is complete unless the user
    explicitly changes scope.
12. Do not invent additional game rules. Keep design decisions
    configurable where that will make later playtesting easier.

**First task:** Inspect the repository, identify the current state, and
ask the minimum set of technical questions needed to begin Milestone 0.
Then proceed milestone by milestone. Build the solo experience first, then add room-based multiplayer without making solo play depend on room infrastructure from the user's point of view. Build the solo experience first,
then add room-based multiplayer without making solo play depend on room
infrastructure from the user's point of view.

------------------------------------------------------------------------

# 11. One-Sentence Game Summary

**Everyone gets the same letters, races to submit valid words, then
compares discoveries after the timer ends --- with optional round twists
adding variety without changing the simple core game.**
