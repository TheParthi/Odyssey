int solve(vector<int>& nums) {
    int n = nums.size();
    int best = n;
    for (int mask = 0; mask < (1 << n); mask++) {
        vector<int> after(n);
        int changed = 0;
        for (int i = 0; i < n; i++) {
            bool off = ((mask >> i) & 1) == 1;
            after[i] = off ? 0 : nums[i];
            if (off && nums[i] == 1) changed++;
        }
        if (changed >= best) continue;
        bool calm = true;
        for (int i = 1; i < n - 1; i++) {
            if (after[i] == 0 && after[i - 1] == 1 && after[i + 1] == 1) {
                calm = false;
                break;
            }
        }
        if (calm) best = changed;
    }
    return best;
}
