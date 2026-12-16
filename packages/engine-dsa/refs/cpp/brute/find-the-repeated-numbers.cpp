vector<int> solve(vector<int>& nums) {
    vector<int> twice;
    for (size_t j = 0; j < nums.size(); j++)
        for (size_t i = 0; i < j; i++) if (nums[i] == nums[j]) twice.push_back(nums[j]);
    return twice;
}
