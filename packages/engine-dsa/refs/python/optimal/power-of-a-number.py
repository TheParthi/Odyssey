def solve(base: int, exponent: int) -> int:
    def power(e):
        if e == 0:
            return 1
        half = power(e // 2)
        square = half * half
        return square * base if e % 2 == 1 else square
    return power(exponent)
