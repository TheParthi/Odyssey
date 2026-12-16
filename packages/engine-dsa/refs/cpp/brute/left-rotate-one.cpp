vector<int> solve(vector<int>& nums) {
    if (nums.empty()) return nums;
    vector<int> out;
    for (size_t i = 1; i < nums.size(); i++) out.push_back(nums[i]);
    out.push_back(nums[0]);
    for (size_t i = 0; i < nums.size(); i++) nums[i] = out[i];
    return nums;
}
