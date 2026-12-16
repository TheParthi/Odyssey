from bisect import bisect_right
from typing import List


def _prefix(tree, upto):
    s = 0
    while upto > 0:
        s += tree[upto]
        upto -= upto & -upto
    return s


def _count_pairs(nums, srt, rank, x):
    tree = [0] * (len(srt) + 1)
    pairs = 0
    for v in nums:
        r = rank[v]
        pairs += _prefix(tree, bisect_right(srt, v + x)) - _prefix(tree, r)
        while r < len(tree):
            tree[r] += 1
            r += r & -r
    return pairs


def solve(nums: List[int], k: int) -> int:
    srt = sorted(set(nums))
    rank = {p: q + 1 for q, p in enumerate(srt)}
    lo, hi = 1, srt[-1] - srt[0]
    answer = -1
    while lo <= hi:
        mid = (lo + hi) // 2
        if _count_pairs(nums, srt, rank, mid) >= k:
            answer = mid
            hi = mid - 1
        else:
            lo = mid + 1
    return answer
