from typing import Any, List, Optional


def solve(a: int, b: int) -> List[int]:
    a ^= b
    b ^= a
    a ^= b
    return [a, b]
