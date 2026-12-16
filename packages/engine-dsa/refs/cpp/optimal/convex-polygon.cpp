bool solve(vector<vector<int>>& points) {
    int n = points.size();
    int sign = 0;
    for (int i = 0; i < n; i++) {
        auto& a = points[i]; auto& b = points[(i + 1) % n]; auto& c = points[(i + 2) % n];
        long long cross = (long long)(b[0] - a[0]) * (c[1] - b[1]) - (long long)(b[1] - a[1]) * (c[0] - b[0]);
        if (cross == 0) continue;
        int sg = cross > 0 ? 1 : -1;
        if (sign != 0 && sg != sign) return false;
        sign = sg;
    }
    return true;
}
