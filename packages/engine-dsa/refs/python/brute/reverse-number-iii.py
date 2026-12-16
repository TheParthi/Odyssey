def solve(n: int) -> int:
    def count_digits(m):
        c = 0
        while m > 0:
            m //= 10
            c += 1
        return c

    def rev(m):
        if m < 10:
            return m
        last = m % 10
        size = count_digits(m)
        rest = rev(m // 10)
        return last * 10 ** (size - 1) + rest

    return rev(n)
