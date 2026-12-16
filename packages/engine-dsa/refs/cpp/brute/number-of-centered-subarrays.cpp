int solve(vector<int>& nums) {
    int n = nums.size(), count = 0;
    for (int l = 0; l < n; l++) {
        for (int r = l; r < n; r++) {
            long long sum = 0;
            for (int k = l; k <= r; k++) sum += nums[k];
            bool found = false;
            for (int k = l; k <= r; k++) {
                if (nums[k] == sum) found = true;
            }
            if (found) count++;
        }
    }
    return count;
}
