vector<int> solve(vector<int>& nums, vector<vector<int>>& queries) {
    const long long MOD = 1000000007LL;
    int n = nums.size(), limit = (int)ceil(sqrt((double)n));
    vector<vector<long long>> suf(max(limit, 1));
    for (int y = 1; y < limit; y++) {
        suf[y].assign(n, 0);
        for (int i = n - 1; i >= 0; i--) suf[y][i] = (nums[i] + (i + y < n ? suf[y][i + y] : 0)) % MOD;
    }
    vector<int> ans;
    for (auto& q : queries) {
        int x = q[0], gap = q[1];
        if (gap < limit) ans.push_back((int)suf[gap][x]);
        else {
            long long total = 0;
            for (int j = x; j < n; j += gap) total = (total + nums[j]) % MOD;
            ans.push_back((int)total);
        }
    }
    return ans;
}
