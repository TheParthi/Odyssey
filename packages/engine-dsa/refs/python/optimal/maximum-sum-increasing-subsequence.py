from typing import List


def solve(arr: List[int]) -> int:
    vals = sorted(set(arr))
    rank = {v: r + 1 for r, v in enumerate(vals)}
    size = len(vals)
    tree = [0] * (size + 1)
    answer = 0
    for x in arr:
        k = rank[x] - 1
        top = 0
        while k > 0:
            top = max(top, tree[k])
            k -= k & -k
        here = top + x
        answer = max(answer, here)
        k = rank[x]
        while k <= size:
            tree[k] = max(tree[k], here)
            k += k & -k
    return answer
