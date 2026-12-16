from abc import ABC, abstractmethod


class Shape(ABC):
    @abstractmethod
    def area(self) -> int:
        ...

    def report(self) -> int:
        return self.area()


class Rectangle(Shape):
    def __init__(self, length: int, width: int):
        self.length = length
        self.width = width

    def area(self) -> int:
        squares = 0
        for _ in range(self.width):
            for _ in range(self.length):
                squares += 1
        return squares


def solve(length: int, width: int) -> int:
    shape: Shape = Rectangle(length, width)
    return shape.report()
