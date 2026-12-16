int solve(vector<vector<int>>& grid) {
    long long half = (long long)grid.size() * grid[0].size() / 2;
    int lo = grid[0][0], hi = grid[0].back();
    for (auto& row : grid) { lo = min(lo, row[0]); hi = max(hi, row.back()); }
    while (lo < hi) {
        long long sum = (long long)lo + hi;
        int mid = (int)(sum >= 0 ? sum / 2 : -((-sum + 1) / 2));
        long long count = 0;
        for (auto& row : grid) count += upper_bound(row.begin(), row.end(), mid) - row.begin();
        if (count <= half) lo = mid + 1; else hi = mid;
    }
    return lo;
}
