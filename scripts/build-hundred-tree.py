#!/usr/bin/env python3
"""build-hundred-tree.py — the public counts behind demo 5 of « One Question per Hundred » (lockilabs/locki-io#17).

Reads the LOCAL lab copy of the census (lab/tree-data.lab.json, untracked: it carries commit dates)
and writes src/hundred/tree.json. No name, no date, no commit message leaves the lab. What is kept:
  rings   one number per root-law commit, oldest first: the ring's share of the trunk's girth
          (wide when the realm committed much since the ring before; the shares sum to 1)
  boughs  one per project, in the order its first helper was born:
            at     how many rings the trunk had when the project was born (where the bough sits)
            twigs  one [agent, commits] per helper, oldest first; agent is a bare ordinal
                   (-1 = the substrate), so an agent keeps one compass angle on every bough
Order and counts are kept; dates and names are not.

Usage: python3 scripts/build-hundred-tree.py        (from the repository root)
"""
import json
from datetime import date
from math import sqrt
from pathlib import Path

root = Path(__file__).resolve().parent.parent
lab = json.loads((root / "lab" / "tree-data.lab.json").read_text())
t0 = date.fromisoformat(lab["trunk"]["born"])
day = lambda s: (date.fromisoformat(s) - t0).days

trunk = sorted(day(d) for d in lab["trunk"]["days"])
helpers = [dict(a=i, b=day(l["born"]), ds=[day(d) for d in l["days"]], p=l["p"]) for i, br in enumerate(lab["branches"]) for l in br["leaves"]]
helpers += [dict(a=-1, b=day(l["born"]), ds=[day(d) for d in l["days"]], p=l["p"]) for l in lab["trunk"]["leaves"]]

# every commit the lab holds, per day: the realm's activity between two rings
per_day = {}
for ds in [trunk] + [h["ds"] for h in helpers] + [[day(d) for d in br["days"]] for br in lab["branches"]]:
    for d in ds:
        per_day[d] = per_day.get(d, 0) + 1
act = [sum(n for d, n in per_day.items() if (trunk[j - 1] if j else -1) < d <= t) for j, t in enumerate(trunk)]
mean = sum(act) / len(act) or 1
raw = [0.35 + sqrt(a / mean) for a in act]
rings = [round(x / sum(raw), 5) for x in raw]

boughs = []
for p in sorted({h["p"] for h in helpers}):
    hs = sorted((h for h in helpers if h["p"] == p), key=lambda h: (h["b"], h["a"]))
    boughs.append({"at": sum(1 for t in trunk if t <= hs[0]["b"]), "twigs": [[h["a"], len(h["ds"])] for h in hs]})

out = {
    "about": "Derived from the realm's census, counts and order only: ring shares of the trunk, and per bough where it sits and each helper's [agent ordinal, commits]. No names, no dates.",
    "rings": rings,
    "boughs": boughs,
}
(root / "src" / "hundred" / "tree.json").write_text(json.dumps(out, ensure_ascii=False) + "\n")
print(f"WROTE src/hundred/tree.json rings={len(rings)} boughs={len(boughs)} leaves={sum(len(b['twigs']) for b in boughs)} commits={sum(c for b in boughs for _, c in b['twigs'])} at={[b['at'] for b in boughs]}")
