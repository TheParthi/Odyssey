int solve(vector<int>& nums, int k, int m) {
    int maxValue = 0;
    for (int x : nums) maxValue = max(maxValue, x);
    int top = 0;
    while ((1LL << top) <= (long long)maxValue + k) top++;
    auto cost = [&](int x, int target) {
        int y = x;
        for (int c = top - 1; c >= 0; c--) {
            if (((target >> c) & 1) == 1 && ((y >> c) & 1) == 0) y = ((y >> c) | 1) << c;
        }
        return y - x;
    };
    for (int v = (1 << top) - 1; v > 0; v--) {
        vector<int> costs;
        for (int x : nums) costs.push_back(cost(x, v));
        sort(costs.begin(), costs.end());
        long long spend = 0;
        for (int i = 0; i < m; i++) spend += costs[i];
        if (spend <= k) return v;
    }
    return 0;
}
