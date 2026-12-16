from typing import Any, List, Optional

def solve(height: int, positions: List[int], directions: str) -> int:
    change = {}
    area = 0
    slope = 0
    for i, p in enumerate(positions):
        area += p
        if directions[i] == 'U':
            slope += 1
            change[height - p] = change.get(height - p, 0) - 2
            change[2 * height - p] = change.get(2 * height - p, 0) + 2
        else:
            slope -= 1
            change[p] = change.get(p, 0) + 2
            change[height + p] = change.get(height + p, 0) - 2
    best = area
    prev = 0
    for t in sorted(change):
        area += slope * (t - prev)
        if area > best:
            best = area
        slope += change[t]
        prev = t
    return best
