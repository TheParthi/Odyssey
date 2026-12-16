def solve(n: int) -> bool:
    text = str(n)
    return sum(int(ch) ** len(text) for ch in text) == n
