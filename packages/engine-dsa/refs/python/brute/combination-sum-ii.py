from typing import List


def solve(candidates: List[int], target: int) -> List[List[int]]:
    a = sorted(candidates)
    seen = set()
    out = []
    for mask in range(1 << len(a)):
        pick = [v for k, v in enumerate(a) if (mask >> k) & 1]
        if sum(pick) != target:
            continue
        key = ','.join(map(str, pick))
        if key in seen:
            continue
        seen.add(key)
        out.append(pick)
    out.sort(key=lambda p: ','.join(map(str, p)))
    return out
