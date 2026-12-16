int solve(vector<vector<int>>& points, int k) {
    int x0 = INT_MAX, x1 = INT_MIN, y0 = INT_MAX, y1 = INT_MIN;
    for (auto& p : points) {
        x0 = min(x0, p[0]);
        x1 = max(x1, p[0]);
        y0 = min(y0, p[1]);
        y1 = max(y1, p[1]);
    }
    for (int t = 0; ; t++) {
        for (int x = x0; x <= x1; x++) {
            for (int y = y0; y <= y1; y++) {
                int c = 0;
                for (auto& p : points) {
                    if (abs(p[0] - x) + abs(p[1] - y) <= t) c++;
                }
                if (c >= k) return t;
            }
        }
    }
}
