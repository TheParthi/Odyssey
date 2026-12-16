def solve(a: int) -> int:
    heap = {}

    class Student:
        def __init__(self, value: int):
            self.ptr = 100 + len(heap)
            heap[self.ptr] = value

    s = Student(a)
    printed = heap[s.ptr]
    del heap[s.ptr]
    return printed
