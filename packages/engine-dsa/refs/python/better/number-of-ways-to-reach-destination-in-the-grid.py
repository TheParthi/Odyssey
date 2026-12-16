from typing import List


def solve(n: int, m: int, k: int, source: List[int], dest: List[int]) -> int:
    MOD = 1000000007
    cur = [[0] * m for _ in range(n)]
    cur[source[0] - 1][source[1] - 1] = 1
    for _ in range(k):
        row_sum = [sum(row) % MOD for row in cur]
        col_sum = [sum(cur[r][c] for r in range(n)) % MOD for c in range(m)]
        cur = [[(row_sum[r] + col_sum[c] - 2 * cur[r][c]) % MOD for c in range(m)] for r in range(n)]
    return cur[dest[0] - 1][dest[1] - 1]
