from typing import Any, List, Optional

def solve(A: int, B: int) -> List[int]:
    def swap_copies(x, y):
        return [y, x]

    pair = swap_copies(A, B)
    A = pair[0]
    B = pair[1]
    return [A, B]
