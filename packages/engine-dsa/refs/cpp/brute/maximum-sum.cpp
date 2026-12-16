int solve(vector<int>& nums) {
    int n = nums.size();
    long long best = LLONG_MIN;
    for (int i = 0; i <= n; i++)
        for (int j = i; j <= n; j++) {
            long long sum = 0;
            for (int k = 0; k < n; k++) sum += (k < i || k >= j) ? -(long long)nums[k] : nums[k];
            best = max(best, sum);
        }
    return (int)best;
}
