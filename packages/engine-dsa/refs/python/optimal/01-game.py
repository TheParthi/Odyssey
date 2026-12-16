def solve(s: str) -> bool:
    zeros = s.count('0')
    ones = len(s) - zeros
    moves = min(zeros, ones)
    return moves % 2 == 1
