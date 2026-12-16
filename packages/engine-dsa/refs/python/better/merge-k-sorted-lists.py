from typing import Any, List, Optional

def solve(lists: List[List[int]]) -> List[int]:
    merged = []
    for lst in lists:
        nxt = []
        i = j = 0
        while i < len(merged) or j < len(lst):
            if j >= len(lst) or (i < len(merged) and merged[i] <= lst[j]):
                nxt.append(merged[i])
                i += 1
            else:
                nxt.append(lst[j])
                j += 1
        merged = nxt
    return merged
