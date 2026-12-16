from typing import List


def solve(arr: List[int]) -> int:
    def f(i: int, j: int) -> int:
        if i > j:
            return 0
        best = 1 + f(i + 1, j)
        if i + 1 <= j and arr[i] == arr[i + 1]:
            best = min(best, 1 + f(i + 2, j))
        for k in range(i + 2, j + 1):
            if arr[i] == arr[k]:
                best = min(best, f(i + 1, k - 1) + f(k + 1, j))
        return best

    return f(0, len(arr) - 1)
