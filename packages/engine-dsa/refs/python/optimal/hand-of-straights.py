from collections import Counter
from typing import Any, List, Optional

def solve(hand: List[int], groupSize: int) -> bool:
    if len(hand) % groupSize != 0:
        return False
    count = Counter(hand)
    for start in sorted(count):
        need = count[start]
        if need == 0:
            continue
        for v in range(start, start + groupSize):
            have = count.get(v, 0)
            if have < need:
                return False
            count[v] = have - need
    return True
