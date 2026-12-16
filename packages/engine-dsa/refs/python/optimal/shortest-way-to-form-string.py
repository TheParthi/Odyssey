def solve(source: str, target: str) -> int:
    m, n = len(source), len(target)
    pieces = j = 0
    while j < n:
        start = j
        i = 0
        while i < m and j < n:
            if source[i] == target[j]:
                j += 1
            i += 1
        if j == start:
            return -1
        pieces += 1
    return pieces
