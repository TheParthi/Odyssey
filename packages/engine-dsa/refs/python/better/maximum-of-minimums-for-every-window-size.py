from typing import Any, List, Optional

def solve(arr: List[int]) -> List[int]:
    n = len(arr)
    ans = [0] * n
    for s in range(n):
        low = arr[s]
        for e in range(s, n):
            low = min(low, arr[e])
            ans[e - s] = max(ans[e - s], low)
    return ans
