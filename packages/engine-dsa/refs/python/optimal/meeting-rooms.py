from typing import List


def solve(intervals: List[List[int]]) -> bool:
    s = sorted(intervals)
    for i in range(1, len(s)):
        if s[i][0] < s[i - 1][1]:
            return False
    return True
