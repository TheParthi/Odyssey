int solve(vector<int>& nums) {
    long long best = LLONG_MIN;
    int n = nums.size();
    for (int i = 0; i < n; i++) {
        long long sum = 0;
        for (int j = i; j < n; j++) {
            sum += nums[j];
            best = max(best, sum);
        }
    }
    return (int)best;
}
