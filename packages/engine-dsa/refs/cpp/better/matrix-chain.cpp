static long long mcCost(const vector<int>& nums, vector<vector<long long>>& memo, int i, int j) {
    if (i == j) return 0;
    if (memo[i][j] != -1) return memo[i][j];
    long long best = LLONG_MAX;
    for (int k = i; k < j; k++) best = min(best, mcCost(nums, memo, i, k) + mcCost(nums, memo, k + 1, j) + (long long)nums[i - 1] * nums[k] * nums[j]);
    return memo[i][j] = best;
}

int solve(vector<int>& nums) {
    int n = nums.size();
    vector<vector<long long>> memo(n, vector<long long>(n, -1));
    return (int)mcCost(nums, memo, 1, n - 1);
}
