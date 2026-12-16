static long long hopScore(vector<int>& nums, int i) {
    if (i == (int)nums.size() - 1) return 0;
    long long best = 0;
    for (int j = i + 1; j < (int)nums.size(); j++) best = max(best, (long long)(j - i) * nums[j] + hopScore(nums, j));
    return best;
}

int solve(vector<int>& nums) {
    return (int)hopScore(nums, 0);
}
