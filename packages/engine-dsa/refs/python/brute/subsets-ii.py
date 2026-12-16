from typing import List


def solve(nums: List[int]) -> List[List[int]]:
    a = sorted(nums)
    seen = set()
    out = []
    for mask in range(1 << len(a)):
        pick = [v for k, v in enumerate(a) if (mask >> k) & 1]
        key = tuple(pick)
        if key in seen:
            continue
        seen.add(key)
        out.append(pick)
    return out
