from typing import Any, List, Optional

def solve(stones: List[List[int]]) -> int:
    n = len(stones)
    seen = [False] * n
    groups = 0
    for s in range(n):
        if seen[s]:
            continue
        groups += 1
        seen[s] = True
        stack = [s]
        while stack:
            i = stack.pop()
            for j in range(n):
                if seen[j] or (stones[j][0] != stones[i][0] and stones[j][1] != stones[i][1]):
                    continue
                seen[j] = True
                stack.append(j)
    return n - groups
