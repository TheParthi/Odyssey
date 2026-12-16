vector<int> solve(vector<int>& nums, vector<vector<int>>& queries) {
    const long long MOD = 1000000007LL;
    vector<int> ans;
    for (auto& q : queries) {
        long long total = 0;
        for (int j = q[0]; j < (int)nums.size(); j += q[1]) total = (total + nums[j]) % MOD;
        ans.push_back((int)total);
    }
    return ans;
}
