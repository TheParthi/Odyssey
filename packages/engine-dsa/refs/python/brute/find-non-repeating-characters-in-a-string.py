from typing import Any, List, Optional


def solve(s: str) -> str:
    out = []
    for c in s:
        count = 0
        for d in s:
            if d == c:
                count += 1
        if count == 1:
            out.append(c)
    return ','.join(out)
