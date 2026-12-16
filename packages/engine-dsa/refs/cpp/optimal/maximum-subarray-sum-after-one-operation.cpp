int solve(vector<int>& nums) {
    long long noOp = nums[0];
    long long withOp = (long long)nums[0] * nums[0];
    long long best = withOp;
    for (size_t i = 1; i < nums.size(); i++) {
        long long x = nums[i];
        withOp = max(withOp + x, max(noOp, 0LL) + x * x);
        noOp = max(noOp, 0LL) + x;
        best = max(best, withOp);
    }
    return (int)best;
}
