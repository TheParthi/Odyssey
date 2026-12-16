from typing import Any, List, Optional

def solve(s: str) -> bool:
    rev = ''
    for k in range(len(s) - 1, -1, -1):
        rev += s[k]
    return rev == s
