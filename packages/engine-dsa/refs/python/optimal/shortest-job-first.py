from typing import Any, List, Optional


def solve(bt: List[int]) -> int:
    clock = waited = 0
    for b in sorted(bt):
        waited += clock
        clock += b
    return waited // len(bt)