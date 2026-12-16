from typing import Any, List, Optional

def solve(s: str, target: str) -> int:
    freq = {}
    for c in s:
        freq[c] = freq.get(c, 0) + 1
    return freq.get(target, 0)
