from typing import List


def solve(arr: List[int], k: int, x: int) -> List[int]:
    used = [False] * len(arr)
    out = []
    for _ in range(k):
        best = -1
        for j in range(len(arr)):
            if used[j]:
                continue
            if best == -1 or abs(arr[j] - x) < abs(arr[best] - x) or (abs(arr[j] - x) == abs(arr[best] - x) and arr[j] < arr[best]):
                best = j
        used[best] = True
        out.append(arr[best])
    out.sort()
    return out
