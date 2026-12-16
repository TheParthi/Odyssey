int solve(vector<int>& nums, vector<int>& costs) {
    int n = nums.size();
    const long long INF = (long long)4e18;
    vector<long long> best(n, INF);
    best[0] = 0;
    for (int i = 0; i < n; i++) {
        if (best[i] == INF) continue;
        long long tallest = -1000000000000LL;
        long long lowest = 1000000000000LL;
        for (int j = i + 1; j < n; j++) {
            bool up = nums[i] <= nums[j] && tallest < nums[i];
            bool down = nums[i] > nums[j] && lowest >= nums[i];
            if (up || down) best[j] = min(best[j], best[i] + costs[j]);
            tallest = max(tallest, (long long)nums[j]);
            lowest = min(lowest, (long long)nums[j]);
        }
    }
    return (int)best[n - 1];
}
