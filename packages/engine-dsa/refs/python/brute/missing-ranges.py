from typing import List


def solve(nums: List[int], lower: int, upper: int) -> List[List[int]]:
    present = set(nums)
    out = []
    start = None
    for x in range(lower, upper + 1):
        if x not in present and start is None:
            start = x
        elif x in present and start is not None:
            out.append([start, x - 1])
            start = None
    if start is not None:
        out.append([start, upper])
    return out
