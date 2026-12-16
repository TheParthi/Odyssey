from typing import Any, List, Optional

def solve(ch: str) -> bool:
    mask = (1 << 0) | (1 << 4) | (1 << 8) | (1 << 14) | (1 << 20)
    idx = (ord(ch[0]) | 32) - 97
    if idx < 0 or idx >= 32:
        return False
    return ((mask >> idx) & 1) == 1
