from typing import List


def solve(board: List[str]) -> List[str]:
    b = [list(row) for row in board]
    blanks = [(r, c) for r in range(4) for c in range(4) if b[r][c] == '.']
    groups = []
    for i in range(4):
        groups.append([(i, k) for k in range(4)])
        groups.append([(k, i) for k in range(4)])
        groups.append([(2 * (i // 2) + k // 2, 2 * (i % 2) + k % 2) for k in range(4)])
    total = len(blanks)
    for code in range(4 ** total):
        for k, (r, c) in enumerate(blanks):
            b[r][c] = str((code // 4 ** (total - 1 - k)) % 4 + 1)
        if all(len({b[r][c] for r, c in g}) == 4 for g in groups):
            return [''.join(row) for row in b]
    return []
