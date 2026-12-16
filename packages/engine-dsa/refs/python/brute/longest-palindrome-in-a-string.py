from typing import Any, List, Optional


def solve(s: str) -> int:
    total = 0
    odd = False
    seen = []
    for ch in s:
        if ch in seen:
            continue
        seen.append(ch)
        times = 0
        for other in s:
            if other == ch:
                times += 1
        total += times - times % 2
        if times % 2 == 1:
            odd = True
    if odd:
        total += 1
    return total
