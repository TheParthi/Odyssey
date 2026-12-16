from typing import Any, List, Optional

def solve(s: str) -> str:
    t = s
    k = t.find(" ")
    while k != -1:
        t = t[:k] + t[k + 1:]
        k = t.find(" ")
    return t
