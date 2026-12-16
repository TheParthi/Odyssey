int solve(vector<int>& nums, int k) {
    int odd = 0;
    for (int i = 0; i < k; i++) if (nums[i] % 2 != 0) odd++;
    int best = odd;
    for (int i = k; i < (int)nums.size(); i++) {
        if (nums[i] % 2 != 0) odd++;
        if (nums[i - k] % 2 != 0) odd--;
        best = max(best, odd);
    }
    return best;
}
