int solve(vector<int>& nums) {
    vector<long long> cnt(80, 0);
    int top = 0;
    for (int x : nums) {
        long long v = x;
        int b = 0;
        while (v > 0) { cnt[b] += v % 2; v /= 2; b++; }
        top = max(top, b);
    }
    long long ans = 0;
    for (int b = 0; b < 79 && (b < top || cnt[b] > 0); b++) {
        if (cnt[b] > 0) ans += 1LL << b;
        if (cnt[b] > 1) cnt[b + 1] += cnt[b] / 2;
    }
    return (int)ans;
}
