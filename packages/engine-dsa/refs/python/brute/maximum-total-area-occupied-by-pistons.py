from typing import Any, List, Optional

def solve(height: int, positions: List[int], directions: str) -> int:
    pos = positions[:]
    dirs = [1 if ch == "U" else -1 for ch in directions]
    area = sum(pos)
    best = area
    for t in range(1, 2 * height + 1):
        for i in range(len(pos)):
            if pos[i] == height and dirs[i] == 1:
                dirs[i] = -1
            elif pos[i] == 0 and dirs[i] == -1:
                dirs[i] = 1
            pos[i] += dirs[i]
            area += dirs[i]
        if area > best:
            best = area
    return best
