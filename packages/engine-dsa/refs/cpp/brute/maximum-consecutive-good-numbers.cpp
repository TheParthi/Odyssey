int solve(vector<int>& nums, vector<int>& goodNumbers) {
    unordered_set<int> good(goodNumbers.begin(), goodNumbers.end());
    int best = 0, n = nums.size();
    for (int i = 0; i < n; i++) {
        int j = i;
        while (j < n && good.count(nums[j])) j++;
        best = max(best, j - i);
    }
    return best;
}
