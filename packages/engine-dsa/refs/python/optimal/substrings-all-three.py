from typing import Any, List, Optional


def solve(s: str) -> int:
    last = {'a': -1, 'b': -1, 'c': -1}
    total = 0
    for i, ch in enumerate(s):
        last[ch] = i
        total += min(last.values()) + 1
    return total