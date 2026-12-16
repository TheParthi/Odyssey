int solve(vector<int>& nums, vector<int>& target) {
    unordered_set<int> values;
    for (size_t i = 0; i < nums.size(); i++) if (nums[i] != target[i]) values.insert(nums[i]);
    return values.size();
}
