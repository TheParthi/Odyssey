int solve(vector<int>& nums) {
    int best = 0;
    for (int start : nums) {
        long long x = start;
        int len = 1;
        while (find(nums.begin(), nums.end(), x + 1) != nums.end()) { x++; len++; }
        best = max(best, len);
    }
    return best;
}
