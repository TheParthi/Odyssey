from typing import Any, List, Optional

def solve(n: int, prereq: List[List[int]]) -> bool:
    done = [False] * n
    taken = 0
    progress = True
    while progress:
        progress = False
        for c in range(n):
            if done[c]:
                continue
            if all(a != c or done[b] for a, b in prereq):
                done[c] = True
                taken += 1
                progress = True
    return taken == n
