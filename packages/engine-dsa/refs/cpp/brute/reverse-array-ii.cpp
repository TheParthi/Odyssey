vector<int> solve(vector<int>& nums) {
    vector<int> copy;
    for (int i = (int)nums.size() - 1; i >= 0; i--) copy.push_back(nums[i]);
    for (size_t i = 0; i < nums.size(); i++) nums[i] = copy[i];
    return nums;
}
