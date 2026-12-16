def solve(a: int) -> int:
    heap = {}

    class Student:
        def __init__(self, value: int):
            self.ptr = 100 + len(heap)
            heap[self.ptr] = value

        def destroy(self) -> None:
            del heap[self.ptr]

    s = Student(a)
    printed = heap[s.ptr]
    s.destroy()
    return printed
