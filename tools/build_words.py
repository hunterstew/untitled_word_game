#!/usr/bin/env python3
"""Build Shared Letters answer + seed word lists.

Adapted from jakeshake/wordly tools/build_words.py (MIT) for this game:

  - Same sources & quality filters (ENABLE, wordfreq, SCOWL, lemminflect,
    NYT Spelling Bee archives, LDNOOBW + blocklists, no letter S).
  - Unique-letter cap raised from 7 → 10 so pools of size 6–10 work for
    both strict (multiset / no free reuse) and free-repeat modes.
  - Outputs plain text for the Vite app (not Spelly Bee JS).

Outputs (committed, served as-is):
  public/dictionary.txt  - accepted answers (validation)
  public/seed-words.txt  - common words used as pangram seeds

At runtime the game filters seeds:
  strict:      length === poolSize
  free-repeat: uniqueLetters === poolSize

Usage:
  pip install wordfreq lemminflect
  python3 tools/build_words.py
"""

from __future__ import annotations

import glob
import json
import os
import re
import subprocess
import tarfile
import unicodedata
import urllib.request

import wordfreq
from lemminflect import getAllInflections

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE = os.path.join(ROOT, "tools", ".cache")
PUBLIC = os.path.join(ROOT, "public")
PETITIONS = os.path.join(ROOT, "tools", "word-petitions.txt")

ENABLE_URL = "https://raw.githubusercontent.com/dolph/dictionary/master/enable1.txt"
SCOWL_URL = (
    "https://downloads.sourceforge.net/project/wordlist/SCOWL/2020.12.07/"
    "scowl-2020.12.07.tar.gz"
)
NYT_ARCHIVES = [
    "tedmiston/spelling-bee-answers",
    "philshem/scrape_bee",
    "bwillenbring/nytimes-bee",
]
BLOCK_URL = (
    "https://raw.githubusercontent.com/LDNOOBW/"
    "List-of-Dirty-Naughty-Obscene-and-Otherwise-Bad-Words/master/en"
)

# Shared Letters pool sizes we care about (seeds + free-repeat unique caps).
MIN_WORD_LEN = 4
MAX_UNIQUE_LETTERS = 10
SEED_LENGTHS = (6, 7, 8, 9, 10)

ALLOW = {
    "escort", "domination", "fingering", "snatch", "scat", "bastinado",
    "strappado", "figging", "shrimping", "snowballing", "scissoring",
    "throating", "undressing", "intercourse", "eunuch", "fecal", "rectum",
    "grope", "butt", "suck", "sucks", "hardcore", "playboy", "swinger",
}

EXTRA_BLOCK = {
    "chink", "chinks", "chinky", "honky", "honkie", "honkies", "dyke", "dykes",
    "retard", "retards", "retarded", "gimp", "gimps", "gimpy", "gook", "gooks",
    "coolie", "coolies", "kaffir", "kaffirs", "jewed", "jewing", "gyp", "gyps",
    "gyped", "gypped", "gyping", "gypping", "wop", "wops", "dago", "dagos",
    "darkey", "darky", "darkie", "squaw", "squaws", "paki", "kike", "kikes",
    "spaz", "spastic", "tranny", "injun", "beaner", "redneck", "rednecks",
    "negro", "negroes", "polack", "hebe", "yid", "yids", "jap", "japs",
    "homo", "homos", "lesbo", "tard", "midget", "midgets", "halfbreed",
    "raghead", "towelhead", "wetback", "coon", "coons", "fag", "fags", "faggot",
}

LATE_BLOCK = {
    "negroid", "mulatto", "mulattoes", "nazi", "nazis", "heil", "heiled",
    "crap", "crapped", "crapping", "crappy", "crappier", "crappiest", "turd",
    "turds", "fart", "farted", "farting", "farts", "poop", "pooped", "pooping",
    "peed", "peeing", "pecker", "peckers", "prick", "pricks", "bimbo", "bimbos",
    "floozy", "floozie", "trollop", "penile", "pubic", "ejaculate", "ejaculated",
    "ejaculating", "bugger", "buggered", "buggering", "buggery", "goddam",
    "goddamn", "goddamned", "damn", "damned", "damning",
}

NEVER_ACCEPT = EXTRA_BLOCK | {
    "negroid", "mulatto", "mulattoes", "nazi", "nazis", "heil", "heiled",
}

BEE_MIN_ZIPF = 2.6
BEE_INFLECTION_BASE_MIN_ZIPF = 2.4
BEE_INFLECTION_TAGS = ("VBD", "VBN", "VBG", "JJR", "JJS")
BEE_INFLECTION_MIN_ZIPF = 1.0
BEE_SCOWL_MAX_LEVEL = 55


def fetch(url, name):
    os.makedirs(CACHE, exist_ok=True)
    path = os.path.join(CACHE, name)
    if not os.path.exists(path):
        print(f"downloading {name}…")
        urllib.request.urlretrieve(url, path)
    with open(path) as f:
        return [line.strip().lower() for line in f if line.strip()]


def scowl_levels():
    os.makedirs(CACHE, exist_ok=True)
    tar_path = os.path.join(CACHE, "scowl.tar.gz")
    if not os.path.exists(tar_path):
        print("downloading SCOWL…")
        urllib.request.urlretrieve(SCOWL_URL, tar_path)
    out_dir = os.path.join(CACHE, "scowl")
    if not os.path.isdir(out_dir):
        with tarfile.open(tar_path) as t:
            t.extractall(out_dir)
    levels = {}
    for path in glob.glob(os.path.join(out_dir, "*", "final", "*")):
        m = re.match(r"(english|american)-words\.(\d+)$", os.path.basename(path))
        if not m:
            continue
        level = int(m.group(2))
        with open(path, encoding="latin-1") as fh:
            for line in fh:
                w = (
                    unicodedata.normalize("NFKD", line.strip())
                    .encode("ascii", "ignore")
                    .decode()
                )
                if re.fullmatch(r"[a-z]+", w):
                    levels[w] = min(levels.get(w, 99), level)
    return levels


def clone_archive(repo):
    path = os.path.join(CACHE, "nyt", repo.replace("/", "__"))
    if not os.path.isdir(path):
        os.makedirs(os.path.dirname(path), exist_ok=True)
        print(f"cloning {repo}…")
        subprocess.run(
            ["git", "clone", "-q", "--depth", "1", f"https://github.com/{repo}", path],
            check=True,
            env={**os.environ, "GIT_LFS_SKIP_SMUDGE": "1"},
        )
    return path


def mask(word):
    m = 0
    for ch in word:
        m |= 1 << (ord(ch) - 97)
    return m


def nyt_history():
    puzzles = {}

    def add(p):
        if not isinstance(p, dict) or "answers" not in p or "printDate" not in p:
            return
        answers = {a.lower() for a in p["answers"] if re.fullmatch(r"[A-Za-z]+", a)}
        letters = "".join(p["validLetters"]).lower()
        puzzles[p["printDate"]] = (mask(letters), mask(p["centerLetter"].lower()), answers)

    ted = clone_archive(NYT_ARCHIVES[0])
    for path in glob.glob(os.path.join(ted, "days", "*.json")):
        with open(path) as fh:
            add(json.load(fh))
    phil = clone_archive(NYT_ARCHIVES[1])
    for path in glob.glob(os.path.join(phil, "data", "*.json")):
        with open(path) as fh:
            day = json.load(fh)
        add(day.get("today"))
        add(day.get("yesterday"))
    bw = clone_archive(NYT_ARCHIVES[2])
    with open(os.path.join(bw, "local_dictionary", "words.json")) as fh:
        extra = {w.lower() for w in re.findall(r'"word":\s*"([A-Za-z]+)"', fh.read())}
    return puzzles, extra


def nyt_verdicts(puzzles, pool):
    masks = [(w, mask(w)) for w in pool]
    verdict = {}
    for date in sorted(puzzles):
        letters, center, answers = puzzles[date]
        for w, m in masks:
            if m & center and not m & ~letters and len(w) >= MIN_WORD_LEN:
                verdict[w] = w in answers
        for a in answers:
            verdict[a] = True
    return verdict


def read_petitions():
    add, remove = set(), set()
    if os.path.exists(PETITIONS):
        with open(PETITIONS) as fh:
            for line in fh:
                w = line.split("#", 1)[0].strip().lower()
                if not w:
                    continue
                (remove if w.startswith("-") else add).add(w.lstrip("-"))
    return add, remove


def playable(w: str) -> bool:
    return (
        len(w) >= MIN_WORD_LEN
        and "s" not in w
        and len(set(w)) <= MAX_UNIQUE_LETTERS
        and re.fullmatch(r"[a-z]+", w) is not None
    )


def main():
    enable = [w for w in fetch(ENABLE_URL, "enable1.txt") if re.fullmatch(r"[a-z]+", w)]
    base_blocked = set(fetch(BLOCK_URL, "blocklist.txt")) - ALLOW
    blocked = base_blocked | EXTRA_BLOCK

    def zipf(w):
        return wordfreq.zipf_frequency(w, "en")

    # Candidate universe: ENABLE ∩ (no S, length, unique-letter cap, not blocked).
    candidates = [
        w
        for w in enable
        if playable(w) and w not in blocked
    ]
    # Seed / hive-picking list: common words only (stable, fair pangrams).
    seeds = sorted(w for w in candidates if zipf(w) >= BEE_MIN_ZIPF)

    blocked |= LATE_BLOCK
    candidates = [w for w in candidates if w not in LATE_BLOCK]
    candidate_set = set(candidates)

    # Fallback “ours” list for words NYT never judged.
    ours = set(seeds)
    for base in enable:
        if base in blocked or zipf(base) < BEE_INFLECTION_BASE_MIN_ZIPF:
            continue
        for tag, forms in getAllInflections(base).items():
            if tag in BEE_INFLECTION_TAGS:
                ours.update(
                    f
                    for f in forms
                    if f in candidate_set and zipf(f) >= BEE_INFLECTION_MIN_ZIPF
                )
    levels = scowl_levels()
    ours.update(w for w in candidates if levels.get(w, 99) <= BEE_SCOWL_MAX_LEVEL)

    puzzles, nyt_extra = nyt_history()
    nyt_answers = {a for _, _, ans in puzzles.values() for a in ans}
    pool = candidate_set | ours | nyt_answers | nyt_extra
    verdict = nyt_verdicts(puzzles, pool)
    nyt_ok = {w for w, ok in verdict.items() if ok}
    untested = {w for w in (ours | nyt_extra) if w not in verdict}

    answers = {w for w in nyt_ok if playable(w) and w not in NEVER_ACCEPT}
    answers |= {w for w in untested if playable(w) and w not in blocked}
    petition_add, petition_remove = read_petitions()
    for w in sorted(petition_add):
        if not playable(w) or w in NEVER_ACCEPT:
            print(f"petition skipped: {w}")
    answers |= {w for w in petition_add if playable(w) and w not in NEVER_ACCEPT}
    answers -= petition_remove
    answer_list = sorted(answers)

    # Seeds must themselves be valid answers so the pangram always scores.
    seed_list = sorted(w for w in seeds if w in answers and w not in LATE_BLOCK)

    os.makedirs(PUBLIC, exist_ok=True)
    with open(os.path.join(PUBLIC, "dictionary.txt"), "w") as f:
        f.write("\n".join(answer_list) + "\n")
    with open(os.path.join(PUBLIC, "seed-words.txt"), "w") as f:
        f.write("\n".join(seed_list) + "\n")

    print(
        f"nyt history: {len(puzzles)} puzzles ({min(puzzles)} .. {max(puzzles)}), "
        f"{len(nyt_ok)} accepted, {sum(1 for v in verdict.values() if not v)} rejected"
    )
    print(f"answers: {len(answer_list)} → public/dictionary.txt")
    print(f"seeds:   {len(seed_list)} → public/seed-words.txt")
    print("strict seeds by length:")
    for n in SEED_LENGTHS:
        print(f"  len={n}: {sum(1 for w in seed_list if len(w) == n)}")
    print("free-repeat seeds by unique-letter count:")
    for n in SEED_LENGTHS:
        print(f"  unique={n}: {sum(1 for w in seed_list if len(set(w)) == n)}")


if __name__ == "__main__":
    main()
