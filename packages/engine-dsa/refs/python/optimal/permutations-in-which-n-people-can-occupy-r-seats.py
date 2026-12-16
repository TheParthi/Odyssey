def solve(n: int, r: int) -> int:
    ans = 1
    for k in range(n, n - r, -1):
        ans = ans * k % 1_000_000_007
    return ans
