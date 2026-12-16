from typing import Any, List, Optional

def solve(s: str) -> bool:
    rest = s
    while True:
        k = 0
        while k + 1 < len(rest) and rest[k:k + 2] not in ('()', '[]', '{}'):
            k += 1
        if k + 1 >= len(rest):
            return len(rest) == 0
        rest = rest[:k] + rest[k + 2:]
