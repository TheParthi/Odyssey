int solve(vector<int>& nums) {
    int best = 0, n = nums.size();
    for (int i = 0; i < n; i++) {
        int zeros = 0;
        for (int j = i; j < n; j++) {
            if (nums[j] == 0) zeros++;
            if (zeros > 1) break;
            best = max(best, j - i + 1);
        }
    }
    return best;
}
