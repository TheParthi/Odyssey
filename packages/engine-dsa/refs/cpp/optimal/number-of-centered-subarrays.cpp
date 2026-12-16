int solve(vector<int>& nums) {
    int count = 0, n = nums.size();
    for (int l = 0; l < n; l++) {
        unordered_set<long long> seen;
        long long sum = 0;
        for (int r = l; r < n; r++) {
            sum += nums[r];
            seen.insert(nums[r]);
            if (seen.count(sum)) count++;
        }
    }
    return count;
}
