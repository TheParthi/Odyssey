vector<double> solve(double length, double width) {
    vector<double> sides = {length, width, length, width};
    double perimeter = 0;
    for (double side : sides) perimeter += side;
    double area = length * width;
    return {area, perimeter};
}
