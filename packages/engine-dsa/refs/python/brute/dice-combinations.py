def solve(n: int) -> int:
    def ways(rest):
        if rest == 0:
            return 1
        count = 0
        for face in range(1, min(6, rest) + 1):
            count = (count + ways(rest - face)) % 1000000007
        return count

    return ways(n)
