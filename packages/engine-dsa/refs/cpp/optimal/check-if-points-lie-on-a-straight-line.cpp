bool solve(vector<vector<int>>& points) {
    long long x0 = points[0][0], y0 = points[0][1];
    long long dx = points[1][0] - x0, dy = points[1][1] - y0;
    for (size_t k = 2; k < points.size(); k++) {
        if (dx * (points[k][1] - y0) - dy * (points[k][0] - x0) != 0) return false;
    }
    return true;
}
