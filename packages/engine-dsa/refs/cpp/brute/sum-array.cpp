long long sumFrom(const vector<int>& nums, size_t i) {
    return i == nums.size() ? 0 : nums[i] + sumFrom(nums, i + 1);
}

int solve(vector<int>& nums) {
    return (int)sumFrom(nums, 0);
}
