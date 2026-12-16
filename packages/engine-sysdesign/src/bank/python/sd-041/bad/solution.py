# Planted bug: the commit jumps to one past the highest finished offset instead of the end of the contiguous prefix.
"""sd-041 Contiguous offset commits: commit only the finished prefix of each partition, every N completions."""


def solve(input):
    every = input["commitEvery"]
    if isinstance(every, bool) or every != int(every) or every < 1:
        raise ValueError("commitEvery must be ≥ 1")
    committed = dict(input["committed"])
    done = {p: set() for p in committed}
    commits = []
    for i, e in enumerate(input["processed"]):
        p = e["partition"]
        if p not in done:
            raise ValueError(f"Unknown partition {p}")
        if e["offset"] >= committed[p]:
            done[p].add(e["offset"])
        if (i + 1) % every != 0:
            continue
        for q in sorted(committed):
            nxt = committed[q]
            s = done[q]
            if s:
                nxt = max(s) + 1
                s.clear()
            if nxt != committed[q]:
                committed[q] = nxt
                commits.append({"at": i, "partition": q, "offset": nxt})
    return {"commits": commits, "final": {p: committed[p] for p in sorted(committed)}, "wouldReprocess": sum(len(s) for s in done.values())}
