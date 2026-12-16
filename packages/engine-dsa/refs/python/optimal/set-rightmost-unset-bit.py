from typing import Any, List, Optional


def solve(n: int) -> int:
    r = (n | (n + 1)) & 0xFFFFFFFF
    return r - (1 << 32) if r >= 1 << 31 else r
