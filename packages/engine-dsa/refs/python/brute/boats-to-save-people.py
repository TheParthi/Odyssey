from typing import Any, List, Optional

def solve(people: List[int], limit: int) -> int:
    w = sorted(people, reverse=True)
    used = [False] * len(w)
    boats = 0
    for i in range(len(w)):
        if used[i]:
            continue
        used[i] = True
        boats += 1
        for j in range(i + 1, len(w)):
            if not used[j] and w[i] + w[j] <= limit:
                used[j] = True
                break
    return boats
