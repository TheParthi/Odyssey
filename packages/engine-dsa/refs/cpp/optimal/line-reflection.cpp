bool solve(vector<vector<int>>& points) {
    auto key = [](long long x, long long y) { return x * 4000000007LL + y; };
    unordered_set<long long> seen;
    long long minX = points[0][0], maxX = points[0][0];
    for (auto& p : points) {
        seen.insert(key(p[0], p[1]));
        minX = min(minX, (long long)p[0]);
        maxX = max(maxX, (long long)p[0]);
    }
    long long s = minX + maxX;
    for (auto& p : points) if (!seen.count(key(s - p[0], p[1]))) return false;
    return true;
}
