int solve(vector<int>& bloom, int k, int m) {
    if ((long long)m * k > (long long)bloom.size()) return -1;
    int first = *min_element(bloom.begin(), bloom.end()), last = *max_element(bloom.begin(), bloom.end());
    for (int d = first; d < last; d++) {
        int run = 0, made = 0;
        for (int day : bloom) {
            if (day <= d) {
                if (++run == k) {
                    made++;
                    run = 0;
                }
            } else run = 0;
        }
        if (made >= m) return d;
    }
    return last;
}
