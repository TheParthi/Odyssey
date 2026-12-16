def solve(s: str) -> int:
    letters = []
    for ch in s:
        if ch not in letters:
            letters.append(ch)
    counts = []
    for l in letters:
        c = 0
        for ch in s:
            if ch == l:
                c += 1
        counts.append(c)
    total = 0
    for rank in range(len(counts)):
        top = 0
        for k in range(1, len(counts)):
            if counts[k] > counts[top]:
                top = k
        total += counts[top] * (rank // 9 + 1)
        counts[top] = -1
    return total
