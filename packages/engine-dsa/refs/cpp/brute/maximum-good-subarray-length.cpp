int solve(vector<int>& nums, vector<int>& badNumbers) {
    unordered_set<int> bad(badNumbers.begin(), badNumbers.end());
    int best = 0, n = nums.size();
    for (int i = 0; i < n; i++) {
        unordered_set<int> seen;
        for (int j = i; j < n; j++) {
            if (bad.count(nums[j])) seen.insert(nums[j]);
            if (seen.size() == badNumbers.size()) break;
            best = max(best, j - i + 1);
        }
    }
    return best;
}
