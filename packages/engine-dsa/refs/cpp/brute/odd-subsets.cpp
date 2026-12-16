vector<vector<int>> solve(vector<int>& nums) {
    int n = nums.size();
    vector<vector<int>> result;
    for (int mask = 1; mask < (1 << n); mask++) {
        int sum = 0;
        vector<int> pick;
        for (int i = 0; i < n; i++) if ((mask >> i) & 1) { sum += nums[i]; pick.push_back(nums[i]); }
        if (sum & 1) result.push_back(pick);
    }
    return result;
}
