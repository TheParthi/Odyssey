int solve(vector<int>& nums) {
    int n = nums.size();
    int total = 0;
    for (int k = 1; k <= n; k++) {
        if (n % k != 0) continue;
        int prev = 0;
        bool ok = true;
        for (int s = 0; s < n && ok; s += k) {
            bool fits = false;
            for (int r = 0; r < k && !fits; r++) {
                vector<int> block(k);
                for (int t = 0; t < k; t++) block[t] = nums[s + (r + t) % k];
                bool up = true;
                for (int t = 1; t < k; t++) {
                    if (block[t - 1] > block[t]) up = false;
                }
                if (up && block[0] >= prev) fits = true;
            }
            ok = fits;
            prev = *max_element(nums.begin() + s, nums.begin() + s + k);
        }
        if (ok) total += k;
    }
    return total;
}
