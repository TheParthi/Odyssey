int solve(vector<vector<int>>& points) {
    long long count = 0;
    for (auto& a : points) {
        unordered_map<long long, int> seen;
        for (auto& b : points) {
            long long dx = (long long)b[0] - a[0], dy = (long long)b[1] - a[1];
            int& before = seen[dx * dx + dy * dy];
            count += 2LL * before;
            before++;
        }
    }
    return (int)count;
}
