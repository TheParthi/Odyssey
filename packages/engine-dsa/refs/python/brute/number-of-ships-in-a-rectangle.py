from typing import Any, List, Optional

def solve(ships: List[List[int]], topRight: List[int], bottomLeft: List[int]) -> int:
    count = 0
    for x in range(bottomLeft[0], topRight[0] + 1):
        for y in range(bottomLeft[1], topRight[1] + 1):
            if any(s[0] == x and s[1] == y for s in ships):
                count += 1
    return count
