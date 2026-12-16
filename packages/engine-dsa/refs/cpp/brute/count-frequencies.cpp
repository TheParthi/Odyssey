vector<vector<int>> solve(vector<int>& nums) {
    int n = nums.size();
    vector<bool> done(n, false);
    vector<vector<int>> out;
    for (int i = 0; i < n; i++) {
        if (done[i]) continue;
        int count = 0;
        for (int j = i; j < n; j++)
            if (nums[j] == nums[i]) { done[j] = true; count++; }
        out.push_back({nums[i], count});
    }
    return out;
}
