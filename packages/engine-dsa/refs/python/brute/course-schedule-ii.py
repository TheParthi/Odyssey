from typing import Any, List, Optional

def solve(n: int, prereq: List[List[int]]) -> List[int]:
    done = [False] * n
    order = []
    while len(order) < n:
        pick = -1
        for c in range(n):
            if not done[c] and all(a != c or done[b] for a, b in prereq):
                pick = c
                break
        if pick == -1:
            return []
        done[pick] = True
        order.append(pick)
    return order
