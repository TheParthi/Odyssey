def solve(compressed: str) -> str:
    totals = {}
    i = 0
    n = len(compressed)
    while i < n:
        letter = compressed[i]
        j = i + 1
        while j < n and '0' <= compressed[j] <= '9':
            j += 1
        totals[letter] = totals.get(letter, 0) + int(compressed[i + 1:j] or '0')
        i = j
    return ''.join(k + str(totals[k]) for k in sorted(totals))
