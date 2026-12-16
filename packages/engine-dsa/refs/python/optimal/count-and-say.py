def solve(n: int) -> str:
    term = '1'
    for _ in range(2, n + 1):
        parts = []
        count = 1
        for i in range(1, len(term) + 1):
            if i < len(term) and term[i] == term[i - 1]:
                count += 1
            else:
                parts.append(str(count) + term[i - 1])
                count = 1
        term = ''.join(parts)
    return term
