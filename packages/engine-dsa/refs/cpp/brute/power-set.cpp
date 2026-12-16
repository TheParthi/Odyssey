vector<vector<int>> solve(vector<int>& nums) {
    int n = nums.size();
    vector<vector<int>> out;
    for (int mask = 0; mask < (1 << n); mask++) {
        vector<int> sub;
        for (int k = 0; k < n; k++) if (mask & (1 << k)) sub.push_back(nums[k]);
        out.push_back(sub);
    }
    return out;
}
