from typing import Any, List, Optional

def solve(A: int, B: int) -> str:
    pair = sorted([A, B])
    if pair[0] == pair[1]:
        return 'Equal'
    return str(pair[1])
