from typing import Any, List, Optional

def solve(r: int) -> List[int]:
    row = [1]
    val = 1
    for j in range(1, r):
        val = val * (r - j) // j
        row.append(val)
    return row
