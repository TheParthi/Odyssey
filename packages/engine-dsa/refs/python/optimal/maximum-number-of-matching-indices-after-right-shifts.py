from typing import List


def solve(nums1: List[int], nums2: List[int]) -> int:
    n = len(nums1)
    where = {}
    for j, v in enumerate(nums2):
        where.setdefault(v, []).append(j)
    votes = [0] * max(n, 1)
    best = 0
    for i, v in enumerate(nums1):
        for j in where.get(v, ()):
            shift = (j - i) % n
            votes[shift] += 1
            if votes[shift] > best:
                best = votes[shift]
    return best
