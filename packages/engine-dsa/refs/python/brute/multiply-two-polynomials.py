from typing import Any, List, Optional

def solve(poly1: List[int], poly2: List[int]) -> List[int]:
    out = [0] * (len(poly1) + len(poly2) - 1)
    for i in range(len(poly1)):
        for j in range(len(poly2)):
            out[i + j] += poly1[i] * poly2[j]
    return out
