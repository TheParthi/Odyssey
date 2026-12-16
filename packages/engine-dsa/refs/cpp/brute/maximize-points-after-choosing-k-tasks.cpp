int solve(vector<int>& technique1, vector<int>& technique2, int k) {
    const long long NONE = LLONG_MIN / 4;
    int n = technique1.size();
    function<long long(int, int)> best = [&](int i, int ones) -> long long {
        if (i == n) return ones >= k ? 0LL : NONE;
        long long a = best(i + 1, ones + 1);
        long long b = best(i + 1, ones);
        if (a != NONE) a += technique1[i];
        if (b != NONE) b += technique2[i];
        return max(a, b);
    };
    return (int)best(0, 0);
}
