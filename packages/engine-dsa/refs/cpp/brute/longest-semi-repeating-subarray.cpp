int solve(vector<int>& nums, int k) {
    int best = 0, n = nums.size();
    for (int i = 0; i < n; i++) {
        unordered_map<int, int> count;
        int rep = 0;
        for (int j = i; j < n; j++) {
            int c = ++count[nums[j]];
            if (c == 2) rep++;
            if (rep > k) break;
            best = max(best, j - i + 1);
        }
    }
    return best;
}
