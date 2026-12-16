def solve(n: int) -> bool:
    def grundy(m: int) -> int:
        if m == 1:
            return 0
        if m == 2:
            return 1
        return (grundy(m - 2) + 1) ^ (grundy(m - 1) + 1)

    return grundy(n) != 0
