vector<int> solve(vector<int>& nums) {
    vector<int> ans(nums.size());
    for (size_t i = 0; i < nums.size(); i++) {
        int found = -1;
        for (size_t j = i + 1; j < nums.size(); j++) {
            if (nums[j] < nums[i]) { found = nums[j]; break; }
        }
        ans[i] = found;
    }
    return ans;
}
