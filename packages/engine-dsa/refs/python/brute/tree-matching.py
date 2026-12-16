from typing import List


def solve(n: int, edges: List[List[int]]) -> int:
    used = [False] * n
    best = 0

    def pick(i, count):
        nonlocal best
        if i == len(edges):
            best = max(best, count)
            return
        pick(i + 1, count)
        a, b = edges[i]
        if not used[a] and not used[b]:
            used[a] = True
            used[b] = True
            pick(i + 1, count + 1)
            used[a] = False
            used[b] = False

    pick(0, 0)
    return best
