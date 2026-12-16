def solve(low: str, high: str) -> int:
    pairs = [('0', '0'), ('1', '1'), ('6', '9'), ('8', '8'), ('9', '6')]

    def grow(k, n):
        if k == 0:
            return ['']
        if k == 1:
            return ['0', '1', '8']
        inner = grow(k - 2, n)
        out = []
        for a, b in pairs:
            if a == '0' and k == n:
                continue
            for mid in inner:
                out.append(a + mid + b)
        return out

    count = 0
    for n in range(len(low), len(high) + 1):
        for s in grow(n, n):
            if (n > len(low) or s >= low) and (n < len(high) or s <= high):
                count += 1
    return count
