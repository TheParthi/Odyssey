from typing import Any, List, Optional

def _trunc_mod(a, k):
    r = abs(a) % abs(k)
    return -r if a < 0 else r

def solve(nums: List[int], k: int) -> bool:
    first = {0: -1}
    rem = 0
    for i, x in enumerate(nums):
        rem = _trunc_mod(rem + x, k)
        if rem not in first:
            first[rem] = i
        elif i - first[rem] >= 2:
            return True
    return False
