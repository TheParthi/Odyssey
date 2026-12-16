int solve(vector<int>& nums) {
    int n = nums.size(), total = 0;
    for (int i = 0; i < n; i++) {
        int orValue = 0;
        unordered_set<int> inside;
        for (int j = i; j < n; j++) {
            orValue |= nums[j];
            inside.insert(nums[j]);
            if (inside.count(orValue)) total++;
        }
    }
    return total;
}
