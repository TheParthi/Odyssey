vector<vector<int>> solve(vector<int>& nums) {
    int odd = -1;
    for (int j = 0; j < (int)nums.size(); j++) if (nums[j] & 1) { odd = j; break; }
    if (odd == -1) return {};
    vector<int> rest;
    for (int j = 0; j < (int)nums.size(); j++) if (j != odd) rest.push_back(nums[j]);
    vector<vector<int>> result;
    for (int mask = 0; mask < (1 << rest.size()); mask++) {
        int parity = 0;
        vector<int> pick;
        for (int i = 0; i < (int)rest.size(); i++)
            if ((mask >> i) & 1) { parity ^= rest[i] & 1; pick.push_back(rest[i]); }
        if (parity == 0) pick.push_back(nums[odd]);
        result.push_back(pick);
    }
    return result;
}
