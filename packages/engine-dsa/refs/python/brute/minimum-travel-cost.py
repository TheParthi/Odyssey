from typing import List, Optional


def solve(root: Optional[TreeNode], cost: List[int], queries: List[List[int]]) -> List[int]:
    now = cost[:]
    total = [0] * len(cost)

    def path_to(node, target, path):
        if node is None:
            return False
        path.append(node.val)
        if node.val == target:
            return True
        found = path_to(node.left, target, path)
        if found:
            return True
        found = path_to(node.right, target, path)
        if found:
            return True
        path.pop()
        return False

    for x, y in queries:
        px = []
        py = []
        path_to(root, x, px)
        path_to(root, y, py)
        same = 0
        while same < len(px) and same < len(py) and px[same] == py[same]:
            same += 1
        route = px[same - 1:] + py[same:]
        for v in route:
            total[v - 1] += now[v - 1]
            now[v - 1] = now[v - 1] // 2
    return total
