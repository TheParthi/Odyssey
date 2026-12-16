static long long bestNAMemo(const vector<int>& nums, vector<long long>& memo, int i) {
    if (i < 0) return 0;
    if (i == 0) return nums[0];
    if (memo[i] != -1) return memo[i];
    return memo[i] = max(nums[i] + bestNAMemo(nums, memo, i - 2), bestNAMemo(nums, memo, i - 1));
}

int solve(vector<int>& nums) {
    vector<long long> memo(nums.size(), -1);
    return (int)bestNAMemo(nums, memo, (int)nums.size() - 1);
}
