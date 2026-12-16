from typing import Any, List, Optional


def solve(s: str) -> int:
    parts = []
    cur = ''
    for ch in s:
        if '0' <= ch <= '9':
            cur += ch
        elif cur != '':
            parts.append(cur)
            cur = ''
    if cur != '':
        parts.append(cur)
    total = 0
    for p in parts:
        total += int(p)
    return total
