from typing import Any, List, Optional

def solve(hand: List[int], groupSize: int) -> bool:
    if len(hand) % groupSize != 0:
        return False
    rest = sorted(hand)
    while rest:
        start = rest[0]
        for v in range(start, start + groupSize):
            if v not in rest:
                return False
            rest.remove(v)
    return True
