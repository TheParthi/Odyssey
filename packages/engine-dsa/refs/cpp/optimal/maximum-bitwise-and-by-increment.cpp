int solve(vector<int>& nums, int k, int m) {
    long long mx = 0;
    for (int v : nums) mx = max(mx, (long long)v);
    int top = 0;
    while ((1LL << top) <= mx + k) top++;
    auto cost = [&](long long x, long long target) {
        long long y = x;
        for (int c = top - 1; c >= 0; c--) {
            if (((target >> c) & 1) == 1 && ((y >> c) & 1) == 0) y = ((y >> c) | 1) << c;
        }
        return y - x;
    };
    long long ans = 0;
    vector<long long> costs(nums.size());
    for (int b = top - 1; b >= 0; b--) {
        long long target = ans | (1LL << b);
        for (size_t i = 0; i < nums.size(); i++) costs[i] = cost(nums[i], target);
        sort(costs.begin(), costs.end());
        long long spend = 0;
        for (int i = 0; i < m; i++) spend += costs[i];
        if (spend <= k) ans = target;
    }
    return (int)ans;
}
