static int countWays(const vector<int>& nums, int k, size_t i, long long sum) {
    if (sum > k) return 0;
    if (i == nums.size()) return sum == k ? 1 : 0;
    return countWays(nums, k, i + 1, sum + nums[i]) + countWays(nums, k, i + 1, sum);
}

int solve(vector<int>& nums, int k) {
    return countWays(nums, k, 0, 0);
}
