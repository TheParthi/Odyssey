import math
from typing import List


def solve(arr: List[int], k: int) -> float:
    parts = [1] * (len(arr) - 1)
    for _ in range(k):
        pick = 0
        for i in range(1, len(parts)):
            if (arr[i + 1] - arr[i]) / parts[i] > (arr[pick + 1] - arr[pick]) / parts[pick]:
                pick = i
        parts[pick] += 1
    best = 0.0
    for i in range(len(parts)):
        best = max(best, (arr[i + 1] - arr[i]) / parts[i])
    return math.floor(best * 1e6 + 0.5) / 1e6
