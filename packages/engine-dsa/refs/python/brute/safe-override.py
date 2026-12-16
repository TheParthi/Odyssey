class Shape:
    def area(self) -> int:
        return 0


class Rectangle(Shape):
    def __init__(self, length: int, width: int):
        self.length = length
        self.width = width

    def area(self) -> int:
        total = 0
        for _ in range(self.width):
            total += self.length
        return total


def solve(length: int, width: int) -> int:
    plain = Shape()
    fallback = plain.area()
    shape: Shape = Rectangle(length, width)
    return shape.area()
