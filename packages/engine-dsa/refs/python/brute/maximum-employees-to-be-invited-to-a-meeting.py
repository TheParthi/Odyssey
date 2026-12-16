from typing import List


def solve(favorite: List[int]) -> int:
    n = len(favorite)
    tail = [0] * n
    big_cycle = 0
    for s in range(n):
        seen = [s]
        cur = favorite[s]
        while cur not in seen:
            seen.append(cur)
            cur = favorite[cur]
        start = seen.index(cur)
        loop = len(seen) - start
        if loop > 2:
            big_cycle = max(big_cycle, loop)
        else:
            tail[cur] = max(tail[cur], start)
    pairs = 0
    for a in range(n):
        if favorite[favorite[a]] == a and a < favorite[a]:
            pairs += 2 + tail[a] + tail[favorite[a]]
    return max(big_cycle, pairs)
