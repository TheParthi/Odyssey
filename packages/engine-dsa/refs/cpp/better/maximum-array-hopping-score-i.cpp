static long long hopMemo(vector<int>& nums, vector<long long>& memo, int i) {
    if (i == (int)nums.size() - 1) return 0;
    if (memo[i] != -1) return memo[i];
    long long best = 0;
    for (int j = i + 1; j < (int)nums.size(); j++) best = max(best, (long long)(j - i) * nums[j] + hopMemo(nums, memo, j));
    memo[i] = best;
    return best;
}

int solve(vector<int>& nums) {
    vector<long long> memo(nums.size(), -1);
    return (int)hopMemo(nums, memo, 0);
}
