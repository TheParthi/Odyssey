int solve(vector<int>& nums, int k) {
    int total = 0, n = nums.size();
    for (int i = 0; i < n; i++) {
        unordered_set<int> seen;
        for (int j = i; j < n; j++) {
            seen.insert(nums[j]);
            if ((int)seen.size() > k) break;
            if ((int)seen.size() == k) total++;
        }
    }
    return total;
}
