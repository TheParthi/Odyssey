def solve(n: int) -> int:
    digits = [int(c) for c in str(n)]
    best = n
    for mask in range(1 << len(digits)):
        value = 0
        for i in range(len(digits)):
            flip = (mask >> i) & 1
            d = 9 - digits[i] if flip == 1 else digits[i]
            value = value * 10 + d
        lead = 9 - digits[0] if (mask & 1) == 1 else digits[0]
        if lead != 0 and value < best:
            best = value
    return best
