from typing import List


def solve(picture: List[str], target: int) -> int:
    row_count = {}
    for row in picture:
        row_count[row] = row_count.get(row, 0) + 1
    col_b = [0] * len(picture[0])
    for row in picture:
        for c, ch in enumerate(row):
            if ch == 'B':
                col_b[c] += 1
    count = 0
    for row, times in row_count.items():
        if times != target or row.count('B') != target:
            continue
        for c, ch in enumerate(row):
            if ch == 'B' and col_b[c] == target:
                count += target
    return count
