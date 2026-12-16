from typing import List


def solve(intervals: List[List[int]], newInterval: List[int]) -> List[List[int]]:
    all_iv = sorted(intervals + [newInterval], key=lambda iv: iv[0])
    out = []
    for s, e in all_iv:
        if out and s <= out[-1][1]:
            out[-1][1] = max(out[-1][1], e)
        else:
            out.append([s, e])
    return out
