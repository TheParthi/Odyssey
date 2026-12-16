from typing import Any, List, Optional

def solve(terms1: List[List[int]], terms2: List[List[int]]) -> List[List[int]]:
    total = {}
    for coefficient, power in terms1:
        total[power] = total.get(power, 0) + coefficient
    for coefficient, power in terms2:
        total[power] = total.get(power, 0) + coefficient
    powers = sorted(total.keys(), reverse=True)
    out = []
    for power in powers:
        if total[power] != 0:
            out.append([total[power], power])
    return out
