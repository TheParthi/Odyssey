abstract class Shape {
    abstract int area();
}

class Rectangle extends Shape {
    int length, width;

    Rectangle(int length, int width) { this.length = length; this.width = width; }

    @Override
    int area() { return length * width; }
}

class Solution {
    public int solve(int length, int width) {
        Shape shape = new Rectangle(length, width);
        return shape.area();
    }
}
