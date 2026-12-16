int solve(int n) {
    auto commonSetBits = [&](int num) {
        int v = n & num, c = 0;
        while (v > 0) { c += v & 1; v >>= 1; }
        return c;
    };
    int ans = 0;
    for (int i = 0; i < 30; i++) if (commonSetBits(1 << i) == 1) ans |= 1 << i;
    return ans;
}
