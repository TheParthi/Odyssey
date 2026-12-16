from typing import Any, List, Optional

def solve(piles: List[int]) -> int:
    def best(left):
        if not left:
            return 0
        top = 0
        for a in range(1, len(left)):
            for b in range(a + 1, len(left)):
                trio = sorted([left[0], left[a], left[b]])
                rest = [x for i, x in enumerate(left) if i != 0 and i != a and i != b]
                top = max(top, trio[1] + best(rest))
        return top

    return best(piles)
