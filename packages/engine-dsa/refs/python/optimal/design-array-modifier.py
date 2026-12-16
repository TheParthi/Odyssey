from typing import List


class ArrayModifier:
    def __init__(self, nums: List[int]) -> None:
        self.arr = list(nums)

    def insert_at_beginning(self, val: int) -> None:
        self.insert_at_position(val, 1)

    def insert_at_end(self, val: int) -> None:
        self.arr.append(val)

    def insert_at_position(self, val: int, pos: int) -> None:
        self.arr.insert(pos - 1, val)

    def get_array(self) -> List[int]:
        return list(self.arr)


def solve(nums: List[int], ops: List[Op]) -> List[List[int]]:
    box = ArrayModifier(nums)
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
