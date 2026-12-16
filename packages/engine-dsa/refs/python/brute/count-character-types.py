from typing import Any, List, Optional

def solve(s: str) -> List[int]:
    groups = ["aeiouAEIOU", "bcdfghjklmnpqrstvwxyzBCDFGHJKLMNPQRSTVWXYZ", "0123456789", " "]
    counts = [0, 0, 0, 0]
    for c in s:
        for g in range(len(groups)):
            if c in groups[g]:
                counts[g] += 1
    return counts
