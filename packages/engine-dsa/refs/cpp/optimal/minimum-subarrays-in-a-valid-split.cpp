int solve(vector<int>& nums) {
    int n = nums.size(), INF = n + 1;
    vector<int> f(n + 1, INF);
    f[n] = 0;
    for (int s = n - 1; s >= 0; s--)
        for (int e = s; e < n; e++) {
            int a = nums[s], b = nums[e];
            while (b != 0) { int r = a % b; a = b; b = r; }
            if (a > 1) f[s] = min(f[s], 1 + f[e + 1]);
        }
    return f[0] >= INF ? -1 : f[0];
}
