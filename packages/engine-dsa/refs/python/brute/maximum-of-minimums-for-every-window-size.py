from typing import Any, List, Optional

def solve(arr: List[int]) -> List[int]:
    n = len(arr)
    ans = []
    for k in range(1, n + 1):
        best = 0
        for s in range(0, n - k + 1):
            low = arr[s]
            for j in range(s + 1, s + k):
                if arr[j] < low:
                    low = arr[j]
            if low > best:
                best = low
        ans.append(best)
    return ans
