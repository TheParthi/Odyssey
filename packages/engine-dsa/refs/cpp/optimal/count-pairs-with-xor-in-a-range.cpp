int solve(vector<int>& nums, int low, int high) {
    const int B = 15;
    vector<array<int, 2>> ch(nums.size() * (B + 1) + 2, {0, 0});
    vector<int> cnt(ch.size(), 0);
    int size = 1;
    auto less = [&](int x, int lim) {
        int n = 0, res = 0;
        for (int b = B; b >= 0; b--) {
            int xb = (x >> b) & 1, lb = (lim >> b) & 1;
            if (lb) { if (ch[n][xb]) res += cnt[ch[n][xb]]; n = ch[n][xb ^ 1]; }
            else n = ch[n][xb];
            if (n == 0) break;
        }
        return res;
    };
    int total = 0;
    for (int x : nums) {
        total += less(x, high + 1) - less(x, low);
        int n = 0;
        for (int b = B; b >= 0; b--) {
            int bit = (x >> b) & 1;
            if (!ch[n][bit]) ch[n][bit] = size++;
            n = ch[n][bit];
            cnt[n]++;
        }
    }
    return total;
}
