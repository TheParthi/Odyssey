class Shape:
    def area(self) -> int:
        return 0


class Rectangle(Shape):
    def __init__(self, length: int, width: int):
        self.length = length
        self.width = width

    def area(self) -> int:
        return self.length * self.width


def solve(length: int, width: int) -> int:
    shape: Shape = Rectangle(length, width)
    return shape.area()
