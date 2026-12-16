int solve(vector<int>& nums) {
    int n = nums.size(), total = 0;
    for (int i = 0; i < n; i++) {
        int orValue = 0;
        for (int j = i; j < n; j++) {
            orValue |= nums[j];
            bool found = false;
            for (int t = i; t <= j; t++) {
                if (nums[t] == orValue) found = true;
            }
            if (found) total++;
        }
    }
    return total;
}
