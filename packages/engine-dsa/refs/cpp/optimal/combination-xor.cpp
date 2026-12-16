vector<vector<int>> solve(vector<int>& nums, int k) {
    int n = nums.size();
    vector<int> xr(1 << n, 0);
    vector<vector<int>> result;
    for (int mask = 1; mask < (1 << n); mask++) {
        int low = mask & -mask;
        xr[mask] = xr[mask ^ low] ^ nums[__builtin_ctz(low)];
        if (xr[mask] == k) {
            vector<int> pick;
            for (int j = 0; j < n; j++) if ((mask >> j) & 1) pick.push_back(nums[j]);
            result.push_back(pick);
        }
    }
    return result;
}
