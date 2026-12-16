int solve(vector<int>& nums) {
    long long best = LLONG_MIN;
    int n = nums.size();
    for (int i = 0; i < n; i++)
        for (int j = i; j < n; j++) {
            long long sum = 0;
            for (int k = i; k <= j; k++) sum += nums[k];
            best = max(best, sum);
        }
    return (int)best;
}
