vector<int> solve(vector<int>& nums) {
    int n = nums.size();
    for (int k = 0; k < n; k++) {
        int slot = abs(nums[k]) - 1;
        if (nums[slot] > 0) nums[slot] = -nums[slot];
    }
    vector<int> m;
    for (int k = 0; k < n; k++) if (nums[k] > 0) m.push_back(k + 1);
    return m;
}
