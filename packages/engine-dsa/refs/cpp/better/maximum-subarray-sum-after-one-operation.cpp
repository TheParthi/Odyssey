int solve(vector<int>& nums) {
    int n = nums.size();
    vector<long long> left(n, 0), right(n, 0);
    for (int i = 1; i < n; i++) left[i] = max(0LL, left[i - 1] + nums[i - 1]);
    for (int i = n - 2; i >= 0; i--) right[i] = max(0LL, right[i + 1] + nums[i + 1]);
    long long best = LLONG_MIN;
    for (int i = 0; i < n; i++) best = max(best, left[i] + (long long)nums[i] * nums[i] + right[i]);
    return (int)best;
}
