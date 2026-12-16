int solve(vector<int>& nums) {
    int n = nums.size(), most = 1;
    for (int mask = 0; mask < (1 << (n - 1)); mask++) {
        vector<long long> blocks;
        long long sum = nums[0];
        for (int g = 1; g < n; g++) {
            if ((mask >> (g - 1)) & 1) {
                blocks.push_back(sum);
                sum = nums[g];
            } else sum += nums[g];
        }
        blocks.push_back(sum);
        vector<long long> flipped(blocks.rbegin(), blocks.rend());
        if (blocks == flipped && (int)blocks.size() > most) most = blocks.size();
    }
    return n - most;
}
