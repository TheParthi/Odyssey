def solve(n: int) -> bool:
    digits = [int(c) for c in str(n)]
    used = [False] * len(digits)
    fact = [1, 1, 2, 6, 24, 120, 720, 5040, 40320, 362880]
    found = False

    def build(value: int, size: int, total: int) -> None:
        nonlocal found
        if size == len(digits):
            if total == value:
                found = True
            return
        for i in range(len(digits)):
            if used[i] or (size == 0 and digits[i] == 0):
                continue
            used[i] = True
            build(value * 10 + digits[i], size + 1, total + fact[digits[i]])
            used[i] = False

    build(0, 0, 0)
    return found
