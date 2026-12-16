from typing import Any, List, Optional

def solve(asteroids: List[int]) -> List[int]:
    row = list(asteroids)
    changed = True
    while changed:
        changed = False
        for i in range(len(row) - 1):
            if row[i] > 0 and row[i + 1] < 0:
                diff = row[i] + row[i + 1]
                if diff > 0:
                    del row[i + 1]
                elif diff < 0:
                    del row[i]
                else:
                    del row[i:i + 2]
                changed = True
                break
    return row
