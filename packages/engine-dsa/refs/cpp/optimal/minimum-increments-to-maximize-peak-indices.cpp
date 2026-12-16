int solve(vector<int>& nums) {
    int n = nums.size();
    vector<long long> cost(n, 0);
    for (int i = 1; i < n - 1; i++) cost[i] = max(0LL, (long long)max(nums[i - 1], nums[i + 1]) + 1 - nums[i]);
    if (n % 2 == 1) {
        long long total = 0;
        for (int i = 1; i < n - 1; i += 2) total += cost[i];
        return (int)total;
    }
    long long right = 0;
    for (int i = 2; i < n - 1; i += 2) right += cost[i];
    long long best = right, left = 0;
    for (int i = 1; i < n - 2; i += 2) {
        left += cost[i];
        right -= cost[i + 1];
        best = min(best, left + right);
    }
    return (int)best;
}
