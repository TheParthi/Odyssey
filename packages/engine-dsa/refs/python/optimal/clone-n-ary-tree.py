from typing import List, Optional


def solve(root: Optional[Node]) -> Result:
    originals = set()

    def clone(node):
        if node is None:
            return None
        originals.add(id(node))
        copy = Node(node.val, [])
        for c in node.children:
            copy.children.append(clone(c))
        return copy

    fresh = clone(root)
    serial = []
    shared = False
    if fresh is not None:
        serial.append(fresh.val)
        serial.append(None)
        again = [fresh]
        h = 0
        while h < len(again):
            cur = again[h]
            h += 1
            shared = shared or id(cur) in originals
            for kid in cur.children:
                serial.append(kid.val)
                again.append(kid)
            serial.append(None)
    while serial and serial[-1] is None:
        serial.pop()
    return Result(serial, not shared)
