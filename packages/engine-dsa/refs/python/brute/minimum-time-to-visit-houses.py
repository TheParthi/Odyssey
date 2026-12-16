from typing import List


def solve(forward: List[int], backward: List[int], queries: List[int]) -> int:
    n = len(forward)
    total = 0
    at = 0
    for to in queries:
        ahead = 0
        pos = at
        while pos != to:
            ahead += forward[pos]
            pos = (pos + 1) % n
        behind = 0
        pos = at
        while pos != to:
            behind += backward[pos]
            pos = (pos - 1 + n) % n
        total += min(ahead, behind)
        at = to
    return total
