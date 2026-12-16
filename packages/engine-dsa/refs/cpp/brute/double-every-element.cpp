vector<int> solve(vector<int>& nums) {
    vector<int> doubled;
    for (int x : nums) doubled.push_back(x * 2);
    for (size_t i = 0; i < nums.size(); i++) nums[i] = doubled[i];
    return nums;
}
