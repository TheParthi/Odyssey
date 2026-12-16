abstract class Shape {
    abstract int area();

    int report() { return area(); }
}

class Rectangle extends Shape {
    int length, width;

    Rectangle(int length, int width) { this.length = length; this.width = width; }

    @Override
    int area() {
        int squares = 0;
        for (int row = 0; row < width; row++)
            for (int col = 0; col < length; col++) squares++;
        return squares;
    }
}

class Solution {
    public int solve(int length, int width) {
        Shape shape = new Rectangle(length, width);
        return shape.report();
    }
}
