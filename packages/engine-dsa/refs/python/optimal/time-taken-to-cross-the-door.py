from typing import List


def solve(arrival: List[int], state: List[int]) -> List[int]:
    n = len(arrival)
    ans = [-1] * n
    q = [[], []]
    head = [0, 0]
    t, last, i = 0, 1, 0
    while i < n or head[0] < len(q[0]) or head[1] < len(q[1]):
        while i < n and arrival[i] <= t:
            q[state[i]].append(i)
            i += 1
        w0 = head[0] < len(q[0])
        w1 = head[1] < len(q[1])
        if w0 and w1:
            ans[q[last][head[last]]] = t
            head[last] += 1
        elif w0 or w1:
            last = 0 if w0 else 1
            ans[q[last][head[last]]] = t
            head[last] += 1
        else:
            last = 1
        t += 1
    return ans
