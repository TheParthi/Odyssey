struct BeautifulDigits {
    string hs, ls;
    int n, k;
    map<long long, long long> memo;
    long long go(int pos, int diff, int rem, bool loT, bool hiT, bool started) {
        if (pos == n) return started && diff == 0 && rem == 0 ? 1 : 0;
        if (abs(diff) > n - pos) return 0;
        long long key = ((((long long)pos * 64 + (diff + 20)) * 32 + rem) * 2 + (loT ? 1 : 0)) * 4 + (hiT ? 2 : 0) + (started ? 1 : 0);
        auto it = memo.find(key);
        if (it != memo.end()) return it->second;
        int from = loT ? ls[pos] - '0' : 0, to = hiT ? hs[pos] - '0' : 9;
        long long count = 0;
        for (int d = from; d <= to; d++) {
            if (!started && d == 0) count += go(pos + 1, 0, 0, loT && d == from, hiT && d == to, false);
            else count += go(pos + 1, diff + (d % 2 == 0 ? 1 : -1), (rem * 10 + d) % k, loT && d == from, hiT && d == to, true);
        }
        return memo[key] = count;
    }
};

int solve(int low, int high, int k) {
    BeautifulDigits b;
    b.hs = to_string(high);
    b.ls = to_string(low);
    while (b.ls.size() < b.hs.size()) b.ls = "0" + b.ls;
    b.n = b.hs.size();
    b.k = k;
    return (int)b.go(0, 0, 0, true, true, false);
}
