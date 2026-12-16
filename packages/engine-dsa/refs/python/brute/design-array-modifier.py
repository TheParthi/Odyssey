from typing import List


class ArrayModifierBrute:
    def __init__(self, nums: List[int]) -> None:
        self.arr = list(nums)

    def insert_at_beginning(self, val: int) -> None:
        self.insert_at_position(val, 1)

    def insert_at_end(self, val: int) -> None:
        self.insert_at_position(val, len(self.arr) + 1)

    def insert_at_position(self, val: int, pos: int) -> None:
        nxt: List[int] = []
        for k in range(len(self.arr)):
            if k == pos - 1:
                nxt.append(val)
            nxt.append(self.arr[k])
        if pos == len(self.arr) + 1:
            nxt.append(val)
        self.arr = nxt

    def get_array(self) -> List[int]:
        return list(self.arr)


def solve(nums: List[int], ops: List[Op]) -> List[List[int]]:
    box = ArrayModifierBrute(nums)
    out = []
    for o in ops:
        if o.op == 'begin':
            box.insert_at_beginning(o.a1)
        elif o.op == 'end':
            box.insert_at_end(o.a1)
        else:
            box.insert_at_position(o.a1, o.a2)
        out.append(box.get_array())
    return out
