from typing import Any, List, Optional

def solve(nums: List[int]) -> str:
    vec = []
    for x in nums:
        bigger = [0] * (len(vec) + 1)
        for k in range(len(vec)):
            bigger[k] = vec[k]
        bigger[len(vec)] = x
        vec = bigger
    return ' '.join(str(v) for v in vec)
