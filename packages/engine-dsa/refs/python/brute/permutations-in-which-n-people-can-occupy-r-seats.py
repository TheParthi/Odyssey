from typing import Any, List, Optional

def solve(n: int, r: int) -> int:
    MOD = 1000000007
    P = [[0] * (r + 1) for _ in range(n + 1)]
    for i in range(n + 1):
        P[i][0] = 1
        for j in range(1, min(i, r) + 1):
            P[i][j] = (P[i - 1][j] + j * P[i - 1][j - 1]) % MOD
    return P[n][r]
