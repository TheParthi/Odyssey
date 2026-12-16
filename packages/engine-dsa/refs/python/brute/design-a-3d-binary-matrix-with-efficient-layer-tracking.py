from typing import List


def solve(n: int, ops: List[Op]) -> List[int]:
    cells = [[[0] * n for _ in range(n)] for _ in range(n)]
    answers = []
    for o in ops:
        if o.op == 'activate':
            cells[o.a1][o.a2][o.a3] = 1
        elif o.op == 'deactivate':
            cells[o.a1][o.a2][o.a3] = 0
        else:
            best = n - 1
            best_count = -1
            for x in range(n - 1, -1, -1):
                count = 0
                for y in range(n):
                    for z in range(n):
                        count += cells[x][y][z]
                if count > best_count:
                    best = x
                    best_count = count
            answers.append(best)
    return answers
