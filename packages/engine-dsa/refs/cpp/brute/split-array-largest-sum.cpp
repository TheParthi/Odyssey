int solve(vector<int>& nums, int k) {
    int mx = 0, total = 0;
    for (int x : nums) {
        mx = max(mx, x);
        total += x;
    }
    for (int cap = mx; cap <= total; cap++) {
        int parts = 1, sum = 0;
        for (int x : nums) {
            if (sum + x > cap) {
                parts++;
                sum = x;
            } else sum += x;
        }
        if (parts <= k) return cap;
    }
    return total;
}
