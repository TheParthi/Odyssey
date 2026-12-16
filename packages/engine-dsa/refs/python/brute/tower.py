from typing import List


def solve(nums: List[int]) -> int:
    tops = []
    for x in nums:
        pick = -1
        for t in range(len(tops)):
            if tops[t] > x and (pick == -1 or tops[t] < tops[pick]):
                pick = t
        if pick == -1:
            tops.append(x)
        else:
            tops[pick] = x
    return len(tops)
