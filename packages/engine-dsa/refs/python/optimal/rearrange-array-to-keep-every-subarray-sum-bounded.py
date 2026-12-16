from typing import List


def solve(nums: List[int]) -> List[int]:
    if all(x == 0 for x in nums):
        return []
    pos = [x for x in nums if x >= 0]
    neg = [x for x in nums if x < 0]
    out = []
    s = 0
    p = q = 0
    while len(out) < len(nums):
        if s <= 0:
            s += pos[p]
            out.append(pos[p])
            p += 1
        else:
            s += neg[q]
            out.append(neg[q])
            q += 1
    return out
