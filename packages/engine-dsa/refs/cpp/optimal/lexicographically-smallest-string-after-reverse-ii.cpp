string solve(string& s) {
    const long long M = 67108859LL, B = 131;
    int n = s.size();
    string r(s.rbegin(), s.rend());
    string t = s + r;
    vector<long long> h(2 * n + 1, 0), pw(2 * n + 1, 1);
    for (int i = 0; i < 2 * n; i++) { h[i + 1] = (h[i] * B + t[i]) % M; pw[i + 1] = pw[i] * B % M; }
    auto seg = [&](int from, int len) { return ((h[from + len] - h[from] * pw[len] % M) % M + M) % M; };
    auto pre = [&](const array<int, 4>& c, int len) { return len <= c[1] ? seg(c[0], len) : (seg(c[0], c[1]) * pw[len - c[1]] + seg(c[2], len - c[1])) % M; };
    auto at = [&](const array<int, 4>& c, int x) { return x < c[1] ? t[c[0] + x] : t[c[2] + x - c[1]]; };
    array<int, 4> best = {0, n, n, 0};
    for (int k = 1; k <= n; k++) {
        array<int, 4> cands[2] = {{2 * n - k, k, k, n - k}, {0, n - k, n, k}};
        for (auto& c : cands) {
            if (at(c, 0) > at(best, 0)) continue;
            int lo = 0, hi = n;
            while (lo < hi) {
                int mid = (lo + hi + 1) >> 1;
                if (pre(best, mid) == pre(c, mid)) lo = mid; else hi = mid - 1;
            }
            if (lo == n) continue;
            if (at(c, lo) < at(best, lo)) best = c;
        }
    }
    return t.substr(best[0], best[1]) + t.substr(best[2], best[3]);
}
