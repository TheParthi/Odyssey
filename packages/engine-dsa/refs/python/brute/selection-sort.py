from typing import List


def solve(nums: List[int]) -> List[int]:
    rest = list(nums)
    out = []
    while rest:
        m = 0
        for k in range(1, len(rest)):
            if rest[k] < rest[m]:
                m = k
        out.append(rest.pop(m))
    return out
