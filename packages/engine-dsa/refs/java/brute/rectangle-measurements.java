class Solution {
    public double[] solve(double length, double width) {
        double[] sides = {length, width, length, width};
        double perimeter = 0;
        for (double side : sides) perimeter += side;
        double area = length * width;
        return new double[] {area, perimeter};
    }
}
