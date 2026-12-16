from typing import Any, List, Optional


def solve(root: Optional[Node]) -> Result:
    originals = set()
    flat = []
    if root is not None:
        flat.append(root.val)
        flat.append(None)
        queue = [root]
        head = 0
        while head < len(queue):
            cur = queue[head]
            head += 1
            originals.add(id(cur))
            for kid in cur.children:
                flat.append(kid.val)
                queue.append(kid)
            flat.append(None)
    fresh = None
    if flat:
        fresh = Node(flat[0])
        fresh.children = []
        built = [fresh]
        head = 0
        k = 2
        while k < len(flat):
            cur = built[head]
            head += 1
            while k < len(flat) and flat[k] is not None:
                kid = Node(flat[k])
                kid.children = []
                cur.children.append(kid)
                built.append(kid)
                k += 1
            k += 1
    serial = []
    shared = False
    if fresh is not None:
        serial.append(fresh.val)
        serial.append(None)
        again = [fresh]
        head = 0
        while head < len(again):
            cur = again[head]
            head += 1
            shared = shared or id(cur) in originals
            for kid in cur.children:
                serial.append(kid.val)
                again.append(kid)
            serial.append(None)
    while serial and serial[-1] is None:
        serial.pop()
    return Result(serial, not shared)
