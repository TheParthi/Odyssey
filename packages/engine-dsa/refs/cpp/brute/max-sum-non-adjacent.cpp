static long long bestNA(const vector<int>& nums, int i) {
    if (i < 0) return 0;
    if (i == 0) return nums[0];
    return max(nums[i] + bestNA(nums, i - 2), bestNA(nums, i - 1));
}

int solve(vector<int>& nums) {
    return (int)bestNA(nums, (int)nums.size() - 1);
}
