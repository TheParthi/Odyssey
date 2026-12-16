vector<int> solve(vector<int>& nums) {
    if (nums.empty()) return nums;
    int first = nums[0];
    for (size_t i = 1; i < nums.size(); i++) nums[i - 1] = nums[i];
    nums.back() = first;
    return nums;
}
