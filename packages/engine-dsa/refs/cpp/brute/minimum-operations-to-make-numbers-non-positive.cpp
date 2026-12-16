int solve(vector<int>& nums, int x, int y) {
    int t = 0;
    while (true) {
        t++;
        long long need = 0;
        for (int v : nums) {
            long long drop = (long long) t * y;
            if (v > drop) {
                long long extra = v - drop;
                need += (extra + (x - y) - 1) / (x - y);
            }
        }
        if (need <= t) {
            return t;
        }
    }
}
