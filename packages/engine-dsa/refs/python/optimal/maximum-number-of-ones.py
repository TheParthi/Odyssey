def solve(width: int, height: int, side: int, maxOnes: int) -> int:
    counts = [0] * (side * side)
    for r in range(height):
        for c in range(width):
            counts[(r % side) * side + (c % side)] += 1
    counts.sort(reverse=True)
    return sum(counts[:maxOnes])
