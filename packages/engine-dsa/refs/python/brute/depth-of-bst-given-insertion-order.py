from typing import List


def solve(order: List[int]) -> int:
    if not order:
        return 0
    # Nodes as parallel arrays: value, left index, right index.
    val = [order[0]]
    left = [-1]
    right = [-1]
    best = 1
    for k in range(1, len(order)):
        x = order[k]
        cur = 0
        d = 1
        while True:
            d += 1
            if x < val[cur]:
                if left[cur] == -1:
                    left[cur] = len(val)
                    break
                cur = left[cur]
            else:
                if right[cur] == -1:
                    right[cur] = len(val)
                    break
                cur = right[cur]
        val.append(x)
        left.append(-1)
        right.append(-1)
        best = max(best, d)
    return best
