int solve(vector<int>& nums, int k) {
    int best = 0;
    for (int s = 0; s + k <= (int)nums.size(); s++) {
        int odd = 0;
        for (int i = s; i < s + k; i++) if (nums[i] % 2 != 0) odd++;
        best = max(best, odd);
    }
    return best;
}
