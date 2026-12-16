from typing import Any, List, Optional

def solve(ns: List[int]) -> str:
    lines = []
    for n in ns:
        row = []
        for k in range(1, 11):
            value = 0
            for _ in range(k):
                value += n
            row.append(str(value))
        lines.append(' '.join(row))
    return '\n'.join(lines)
