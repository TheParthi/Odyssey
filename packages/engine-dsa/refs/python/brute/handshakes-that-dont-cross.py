def solve(numPeople: int) -> int:
    MOD = 1000000007

    def ways(m: int) -> int:
        if m == 0:
            return 1
        total = 0
        for a in range(0, m, 2):
            total = (total + ways(a) * ways(m - 2 - a)) % MOD
        return total

    return ways(numPeople)
