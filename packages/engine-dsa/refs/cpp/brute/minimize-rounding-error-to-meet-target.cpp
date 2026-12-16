string solve(vector<string>& prices, int target) {
    int n = prices.size();
    vector<long long> milli(n);
    for (int i = 0; i < n; i++) milli[i] = llround(stod(prices[i]) * 1000);
    long long best = -1;
    for (int mask = 0; mask < (1 << n); mask++) {
        long long sum = 0, error = 0;
        for (int b = 0; b < n; b++) {
            long long q = milli[b] / 1000, r = milli[b] % 1000;
            if (r < 0) { r += 1000; q--; }
            long long fl = q, ce = q + (r != 0 ? 1 : 0);
            if ((mask >> b) & 1) { sum += ce; error += ce * 1000 - milli[b]; }
            else { sum += fl; error += milli[b] - fl * 1000; }
        }
        if (sum == target && (best == -1 || error < best)) best = error;
    }
    if (best == -1) return "-1";
    char buf[64];
    snprintf(buf, sizeof buf, "%lld.%03lld", best / 1000, best % 1000);
    return buf;
}
