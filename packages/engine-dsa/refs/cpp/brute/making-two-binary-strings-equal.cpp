long long solve(string& s, string& t, int flipCost, int swapCost, int crossCost) {
    long long a = 0, b = 0;
    for (size_t i = 0; i < s.size(); i++) {
        if (s[i] == '0' && t[i] == '1') a++;
        else if (s[i] == '1' && t[i] == '0') b++;
    }
    long long best = LLONG_MAX;
    for (long long k = 0; k <= min(a, b); k++) {
        long long same = (a - k) / 2 + (b - k) / 2;
        for (long long m = 0; m <= same; m++) {
            long long cost = k * swapCost + m * ((long long)swapCost + crossCost) + (a + b - 2 * k - 2 * m) * flipCost;
            if (cost < best) best = cost;
        }
    }
    return best;
}
