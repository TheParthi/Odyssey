def solve(n: int) -> int:
    MOD = 1000000007
    count = 0
    for x in range(10 ** n):
        s = str(x).zfill(n)
        if all(c in ('02468' if i % 2 == 0 else '2357') for i, c in enumerate(s)):
            count += 1
    return count % MOD
