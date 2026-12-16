from typing import List


def solve(n: int, m: int, k: int, source: List[int], dest: List[int]) -> int:
    MOD = 1000000007

    def walk(r: int, c: int, left: int) -> int:
        if left == 0:
            return 1 if r == dest[0] and c == dest[1] else 0
        ways = 0
        for col in range(1, m + 1):
            if col != c:
                ways = (ways + walk(r, col, left - 1)) % MOD
        for row in range(1, n + 1):
            if row != r:
                ways = (ways + walk(row, c, left - 1)) % MOD
        return ways

    return walk(source[0], source[1], k)
