from typing import Any, List, Optional

def solve(v1: List[int], v2: List[int]) -> List[int]:
    all_values = []
    for k in range(max(len(v1), len(v2))):
        if k < len(v1):
            all_values.append(v1[k])
        if k < len(v2):
            all_values.append(v2[k])
    out = []
    at = 0
    while at < len(all_values):
        out.append(all_values[at])
        at += 1
    return out
