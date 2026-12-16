from typing import List


def solve(digitSum: List[int]) -> int:
    MOD = 1000000007
    ds = [0] * 5001
    for v in range(1, 5001):
        ds[v] = ds[v // 10] + v % 10
    prev = [-1]
    ways = [1]
    for t in digitSum:
        cur = [v for v in range(5001) if ds[v] == t]
        nxt = []
        j = 0
        acc = 0
        for value in cur:
            while j < len(prev) and prev[j] <= value:
                acc = (acc + ways[j]) % MOD
                j += 1
            nxt.append(acc)
        prev = cur
        ways = nxt
    return sum(ways) % MOD
