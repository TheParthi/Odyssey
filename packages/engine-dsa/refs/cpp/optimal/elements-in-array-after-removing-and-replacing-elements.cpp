vector<int> solve(vector<int>& nums, vector<vector<int>>& queries) {
    int n = nums.size();
    vector<int> ans;
    for (auto& q : queries) {
        int t = q[0] % (2 * n), index = q[1];
        if (t < n && index < n - t) ans.push_back(nums[t + index]);
        else if (t >= n && index < t - n) ans.push_back(nums[index]);
        else ans.push_back(-1);
    }
    return ans;
}
