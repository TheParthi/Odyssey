def solve(n: int) -> int:
    def rev(m, acc):
        if m == 0:
            return acc
        return rev(m // 10, acc * 10 + m % 10)
    return rev(n, 0)
