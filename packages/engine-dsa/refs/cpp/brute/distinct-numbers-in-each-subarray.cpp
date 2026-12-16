vector<int> solve(vector<int>& nums, int k) {
    vector<int> ans;
    for (int i = 0; i + k <= (int)nums.size(); i++) {
        unordered_set<int> seen;
        for (int j = i; j < i + k; j++) seen.insert(nums[j]);
        ans.push_back(seen.size());
    }
    return ans;
}
