def solve(s: str) -> bool:
    return sum(ord(c) - 48 for c in s) % 9 == 0
