from typing import Any, List, Optional

def solve(lists: List[List[int]]) -> List[int]:
    allv = sorted((x, g) for g, lst in enumerate(lists) for x in lst)
    seen = [0] * len(lists)
    covered = 0
    lo = 0
    best = [allv[0][0], allv[-1][0]]
    for hi in range(len(allv)):
        if seen[allv[hi][1]] == 0:
            covered += 1
        seen[allv[hi][1]] += 1
        while covered == len(lists):
            if allv[hi][0] - allv[lo][0] < best[1] - best[0]:
                best = [allv[lo][0], allv[hi][0]]
            seen[allv[lo][1]] -= 1
            if seen[allv[lo][1]] == 0:
                covered -= 1
            lo += 1
    return best
