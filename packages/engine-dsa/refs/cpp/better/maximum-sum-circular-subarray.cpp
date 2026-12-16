int solve(vector<int>& nums) {
    int n = nums.size();
    int best = nums[0], cur = 0;
    for (int i = 0; i < n; i++) {
        cur = max(cur + nums[i], nums[i]);
        best = max(best, cur);
    }
    vector<int> rightBest(n, 0);
    int suffix = 0;
    for (int i = n - 1; i >= 0; i--) {
        suffix += nums[i];
        rightBest[i] = i == n - 1 ? suffix : max(rightBest[i + 1], suffix);
    }
    int prefix = 0;
    for (int i = 0; i + 1 < n; i++) {
        prefix += nums[i];
        best = max(best, prefix + rightBest[i + 1]);
    }
    return best;
}
