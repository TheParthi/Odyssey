def solve(n: int) -> bool:
    text = str(n)
    return text == text[::-1]
