from typing import Any, List, Optional

def solve(A: int, B: int, C: int) -> int:
    if A >= B and A >= C:
        return A
    if B >= A and B >= C:
        return B
    return C
