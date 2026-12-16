int solve(vector<int>& nums) {
    int n = nums.size();
    vector<int> len(n, 1);
    int best = 0;
    for (int i = 0; i < n; i++) {
        for (int j = 0; j < i; j++) {
            if (nums[j] >= nums[i] && len[j] + 1 > len[i]) len[i] = len[j] + 1;
        }
        best = max(best, len[i]);
    }
    return best;
}
