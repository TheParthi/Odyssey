from typing import List


def solve(n: int, m: int, arr: List[int]) -> int:
    MOD = 1000000007

    def go(i, prev):
        if i == n:
            return 1
        total = 0
        for v in range(1, m + 1):
            if arr[i] != 0 and v != arr[i]:
                continue
            if i > 0 and abs(v - prev) > 1:
                continue
            total = (total + go(i + 1, v)) % MOD
        return total

    return go(0, 0)
