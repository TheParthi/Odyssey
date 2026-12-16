int solve(vector<int>& nums, int target) {
    int n = nums.size();
    int best = -1;
    for (int mask = 0; mask < (1 << n); mask++) {
        int x = 0;
        int kept = 0;
        for (int i = 0; i < n; i++) {
            if ((mask >> i) & 1) {
                x ^= nums[i];
                kept++;
            }
        }
        if (x == target && kept > best) best = kept;
    }
    return best == -1 ? -1 : n - best;
}
