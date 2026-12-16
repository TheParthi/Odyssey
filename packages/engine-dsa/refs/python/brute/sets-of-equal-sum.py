def solve(n: int) -> int:
    total = n * (n + 1) // 2
    if total % 2 != 0:
        return 0

    def ways(i, rem):
        if rem == 0:
            return 1
        if i == 0 or rem < 0:
            return 0
        return (ways(i - 1, rem - i) + ways(i - 1, rem)) % 1000000007

    return ways(n - 1, total // 2)
