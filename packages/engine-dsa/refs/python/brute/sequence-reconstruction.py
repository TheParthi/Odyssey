import sys
from typing import List


def solve(nums: List[int], sequences: List[List[int]]) -> bool:
    sys.setrecursionlimit(10000)
    n = len(nums)
    before = [[] for _ in range(n + 1)]
    for s in sequences:
        for p in range(1, len(s)):
            before[s[p]].append(s[p - 1])
    placed = [False] * (n + 1)
    found = [0]

    def extend(size):
        if size == n:
            found[0] += 1
            return
        for v in range(1, n + 1):
            if found[0] < 2 and not placed[v] and all(placed[w] for w in before[v]):
                placed[v] = True
                extend(size + 1)
                placed[v] = False

    extend(0)
    return found[0] == 1
