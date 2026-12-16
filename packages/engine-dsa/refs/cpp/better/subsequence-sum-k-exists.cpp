static bool goSum(const vector<int>& nums, int k, size_t i, long long sum) {
    if (sum == k) return true;
    if (i == nums.size() || sum > k) return false;
    return goSum(nums, k, i + 1, sum + nums[i]) || goSum(nums, k, i + 1, sum);
}

bool solve(vector<int>& nums, int k) {
    return goSum(nums, k, 0, 0);
}
