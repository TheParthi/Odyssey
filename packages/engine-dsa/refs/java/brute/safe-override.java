class Shape {
    int area() { return 0; }
}

class Rectangle extends Shape {
    int length, width;

    Rectangle(int length, int width) { this.length = length; this.width = width; }

    @Override
    int area() {
        int total = 0;
        for (int k = 0; k < width; k++) total += length;
        return total;
    }
}

class Solution {
    public int solve(int length, int width) {
        Shape plain = new Shape();
        int fallback = plain.area();
        Shape shape = new Rectangle(length, width);
        return shape.area();
    }
}
