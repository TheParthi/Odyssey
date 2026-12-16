int solve(vector<int>& nums) {
    int best = 0, n = nums.size();
    for (int i = 0; i < n; i++) {
        int len = 0;
        while (i + len < n && nums[i + len] == 1) len++;
        best = max(best, len);
    }
    return best;
}
