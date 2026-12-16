int solve(string& s, int cost1, int cost2) {
    function<long long(int, int)> best = [&](int lo, int len) -> long long {
        int ones = 0;
        for (int i = lo; i < lo + len; i++) {
            if (s[i] == '1') ones++;
        }
        long long own = ones == 0 ? (long long)cost2 : (long long)len * ones * cost1;
        if (len % 2 == 1) return own;
        int half = len / 2;
        long long split = best(lo, half) + best(lo + half, half);
        return min(own, split);
    };
    return (int)best(0, (int)s.size());
}
