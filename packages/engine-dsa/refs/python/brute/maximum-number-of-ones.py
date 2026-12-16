def solve(width: int, height: int, side: int, maxOnes: int) -> int:
    counts = []
    for a in range(side):
        for b in range(side):
            cnt = 0
            for r in range(height):
                for c in range(width):
                    if r % side == a and c % side == b:
                        cnt += 1
            counts.append(cnt)
    total = 0
    for _ in range(maxOnes):
        best = 0
        for k in range(1, len(counts)):
            if counts[k] > counts[best]:
                best = k
        total += counts[best]
        counts[best] = -1
    return total
