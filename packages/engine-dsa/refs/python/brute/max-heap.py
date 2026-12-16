from typing import Any, List, Optional

def solve(ops: List[Op]) -> List[int]:
    bag, out = [], []
    for op in ops:
        if op.type == 'push':
            bag.append(op.value)
        elif not bag:
            out.append(-1)
        else:
            m = 0
            for k in range(1, len(bag)):
                if bag[k] > bag[m]:
                    m = k
            out.append(bag.pop(m))
    return out
