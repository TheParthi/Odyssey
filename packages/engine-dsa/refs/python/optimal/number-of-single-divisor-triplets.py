from collections import Counter
from typing import List


def solve(nums: List[int]) -> int:
    cnt = Counter(nums)
    vals = sorted(cnt)
    count = 0
    for a in vals:
        for b in vals:
            for c in vals:
                s = a + b + c
                hits = (s % a == 0) + (s % b == 0) + (s % c == 0)
                if hits != 1:
                    continue
                count += cnt[a] * (cnt[b] - (a == b)) * (cnt[c] - (a == c) - (b == c))
    return count
