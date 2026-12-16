int solve(vector<int>& nums) {
    long long m1 = LLONG_MIN, m2 = LLONG_MIN, m3 = LLONG_MIN, n1 = LLONG_MAX, n2 = LLONG_MAX;
    for (int v : nums) {
        long long x = v;
        if (x > m1) { m3 = m2; m2 = m1; m1 = x; }
        else if (x > m2) { m3 = m2; m2 = x; }
        else if (x > m3) m3 = x;
        if (x < n1) { n2 = n1; n1 = x; }
        else if (x < n2) n2 = x;
    }
    return (int)max(m1 * m2 * m3, n1 * n2 * m1);
}
