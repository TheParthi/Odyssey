struct Point { int x, y; Point(int px, int py) : x(px), y(py) {} };
vector<int> solve(int x, int y) {
    Point p(x, y);
    return {p.x, p.y};
}
