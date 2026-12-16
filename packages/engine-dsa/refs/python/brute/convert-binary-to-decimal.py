def solve(s: str) -> int:
    value = 0
    for i in range(len(s)):
        if s[i] == '1':
            power = 1
            for _ in range(len(s) - 1 - i):
                power *= 2
            value += power
    return value
