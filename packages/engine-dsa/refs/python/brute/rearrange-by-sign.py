from typing import List


def solve(nums: List[int]) -> List[int]:
    pos = [x for x in nums if x > 0]
    neg = [x for x in nums if x <= 0]
    out = []
    for i in range(len(pos)):
        out.append(pos[i])
        out.append(neg[i])
    return out
