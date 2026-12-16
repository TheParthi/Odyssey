static long long mcCost(const vector<int>& nums, int i, int j) {
    if (i == j) return 0;
    long long best = LLONG_MAX;
    for (int k = i; k < j; k++) best = min(best, mcCost(nums, i, k) + mcCost(nums, k + 1, j) + (long long)nums[i - 1] * nums[k] * nums[j]);
    return best;
}

int solve(vector<int>& nums) {
    return (int)mcCost(nums, 1, (int)nums.size() - 1);
}
