def solve(n: int) -> bool:
    fact = [1, 1, 2, 6, 24, 120, 720, 5040, 40320, 362880]
    text = str(n)
    total = 0
    for ch in text:
        total += fact[int(ch)]
    return sorted(text) == sorted(str(total))
