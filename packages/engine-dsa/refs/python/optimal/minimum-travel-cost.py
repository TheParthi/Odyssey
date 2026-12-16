from typing import List, Optional


def solve(root: Optional[TreeNode], cost: List[int], queries: List[List[int]]) -> List[int]:
    n = len(cost)
    up = [0] * (n + 1)
    depth = [0] * (n + 1)
    order = []
    queue = [root]
    head = 0
    while head < len(queue):
        node = queue[head]
        head += 1
        order.append(node.val)
        for ch in (node.left, node.right):
            if ch is not None:
                up[ch.val] = node.val
                depth[ch.val] = depth[node.val] + 1
                queue.append(ch)
    visits = [0] * (n + 1)
    for x, y in queries:
        a, b = x, y
        while depth[a] > depth[b]:
            a = up[a]
        while depth[b] > depth[a]:
            b = up[b]
        while a != b:
            a, b = up[a], up[b]
        visits[x] += 1
        visits[y] += 1
        visits[a] -= 1
        if up[a] != 0:
            visits[up[a]] -= 1
    total = [0] * n
    for k in range(n - 1, -1, -1):
        v = order[k]
        if up[v] != 0:
            visits[up[v]] += visits[v]
        price = cost[v - 1]
        t = 0
        while t < visits[v] and price > 0:
            total[v - 1] += price
            price //= 2
            t += 1
    return total
