bool solve(vector<vector<int>>& points) {
    long long minX = points[0][0];
    long long maxX = points[0][0];
    for (auto& p : points) {
        minX = min(minX, (long long)p[0]);
        maxX = max(maxX, (long long)p[0]);
    }
    long long s = minX + maxX;
    for (auto& p : points) {
        bool found = false;
        for (auto& q : points) {
            if (q[0] == s - p[0] && q[1] == p[1]) {
                found = true;
                break;
            }
        }
        if (!found) {
            return false;
        }
    }
    return true;
}
