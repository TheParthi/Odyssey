def solve(keyboard: str, word: str) -> int:
    where = {ch: k for k, ch in enumerate(keyboard)}
    at = 0
    total = 0
    for ch in word:
        p = where[ch]
        total += abs(p - at)
        at = p
    return total
