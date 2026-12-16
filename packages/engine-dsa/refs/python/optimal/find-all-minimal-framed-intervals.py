from typing import List


def solve(seq: List[int]) -> List[List[int]]:
    mins = []
    maxs = []
    by_key = {}
    result = []
    last_l = -1
    for R, v in enumerate(seq):
        while maxs and seq[maxs[-1]] < v:
            maxs.pop()
        fence = maxs[-1] if maxs else -1
        maxs.append(R)
        while mins and seq[mins[-1]] > v:
            gone = mins.pop()
            by_key[seq[gone] - gone].pop()
        same = by_key.setdefault(v - R, [])
        L = same[-1] if same else -1
        if L > fence and L > last_l:
            result.append([L + 1, R + 1])
            last_l = L
        same.append(R)
        mins.append(R)
    return result
