vector<int> solve(vector<int>& nums, vector<vector<int>>& queries) {
    vector<int> ans;
    for (auto& q : queries) {
        int x = q[0], m = q[1], best = -1;
        for (int v : nums) if (v <= m) best = max(best, x ^ v);
        ans.push_back(best);
    }
    return ans;
}
