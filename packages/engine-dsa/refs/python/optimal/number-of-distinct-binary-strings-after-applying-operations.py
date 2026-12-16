def solve(s: str, k: int) -> int:
    MOD = 1000000007
    count = 1
    for _ in range(len(s) - k + 1):
        count = count * 2 % MOD
    return count
