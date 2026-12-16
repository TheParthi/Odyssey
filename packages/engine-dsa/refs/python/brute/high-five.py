from typing import List


def solve(items: List[List[int]]) -> List[List[int]]:
    ids = []
    for e in items:
        if e[0] not in ids:
            ids.append(e[0])
    ids.sort()
    out = []
    for sid in ids:
        scores = [e[1] for e in items if e[0] == sid]
        scores.sort(reverse=True)
        total = 0
        for t in range(5):
            total += scores[t]
        out.append([sid, total // 5])
    return out
