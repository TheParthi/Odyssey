from typing import List


def solve(n: int, m: int, k: int, source: List[int], dest: List[int]) -> int:
    MOD = 1000000007
    same = in_row = in_col = other = 0
    if source[0] == dest[0] and source[1] == dest[1]:
        same = 1
    elif source[0] == dest[0]:
        in_row = 1
    elif source[1] == dest[1]:
        in_col = 1
    else:
        other = 1
    for _ in range(k):
        same, in_row, in_col, other = (
            (in_row + in_col) % MOD,
            (same * (m - 1) + in_row * (m - 2) + other) % MOD,
            (same * (n - 1) + in_col * (n - 2) + other) % MOD,
            (in_row * (n - 1) + in_col * (m - 1) + other * (n + m - 4)) % MOD,
        )
    return same
