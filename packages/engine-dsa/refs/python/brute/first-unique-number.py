from typing import Any, List, Optional

def solve(nums: List[int], ops: List[Op]) -> List[int]:
    all_values = list(nums)
    out = []
    for o in ops:
        if o.op == "show":
            found = -1
            for x in all_values:
                seen = 0
                for y in all_values:
                    if y == x:
                        seen += 1
                if seen == 1:
                    found = x
                    break
            out.append(found)
        else:
            all_values.append(o.a1)
    return out
