def solve(s: str) -> int:
    total_pairs = sum(1 for i in range(1, len(s)) if s[i] == 'v' and s[i - 1] == 'v')
    seen = 0
    total = 0
    for i, ch in enumerate(s):
        if ch == 'o':
            total += seen * (total_pairs - seen)
        elif i > 0 and s[i - 1] == 'v':
            seen += 1
    return total
