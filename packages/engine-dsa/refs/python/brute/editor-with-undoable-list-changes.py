from typing import Any, List, Optional

def solve(ops: List[Op]) -> List[str]:
    lst = []
    saved = []
    out = []
    for op in ops:
        if op.op == "INSERT":
            if op.a1 < 0 or op.a1 > len(lst):
                out.append("INVALID")
            else:
                saved.append(lst[:])
                lst.insert(op.a1, op.a2)
                out.append("")
        elif op.op == "DELETE":
            if op.a1 < 0 or op.a1 >= len(lst):
                out.append("INVALID")
            else:
                saved.append(lst[:])
                del lst[op.a1]
                out.append("")
        elif op.op == "UNDO":
            if not saved:
                out.append("EMPTY HISTORY")
            else:
                lst = saved.pop()
                out.append("")
        else:
            out.append(" ".join(str(x) for x in lst))
    return out
