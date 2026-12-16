from typing import List


def solve(nums: List[int]) -> List[int]:
    count = [0] * 201
    for x in nums:
        count[x + 100] += 1
    out = []
    for v in range(101):
        out += [-v] * count[100 - v]
        if v:
            out += [v] * count[100 + v]
    return out
