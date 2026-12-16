vector<vector<int>> solve(vector<vector<int>>& buildings) {
    vector<vector<int>> result;
    if (buildings.empty()) return result;
    int lo = INT_MAX, hi = INT_MIN;
    for (auto& b : buildings) {
        lo = min(lo, b[0]);
        hi = max(hi, b[1]);
    }
    for (int x = lo; x < hi; x++) {
        long long sum = 0;
        int count = 0;
        for (auto& b : buildings)
            if (b[0] <= x && x < b[1]) {
                sum += b[2];
                count++;
            }
        if (count == 0) continue;
        int avg = (int)(sum / count);
        if (!result.empty() && result.back()[1] == x && result.back()[2] == avg) result.back()[1] = x + 1;
        else result.push_back({x, x + 1, avg});
    }
    return result;
}
