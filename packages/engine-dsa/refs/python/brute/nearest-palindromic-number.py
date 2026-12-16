def solve(n: str) -> str:
    value = int(n)
    dist = 1
    while True:
        s = str(value - dist)
        if value - dist >= 0 and s == s[::-1]:
            return s
        s = str(value + dist)
        if s == s[::-1]:
            return s
        dist += 1
