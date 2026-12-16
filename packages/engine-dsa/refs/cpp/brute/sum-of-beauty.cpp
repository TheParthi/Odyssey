int solve(string& s) {
    int total = 0, n = s.size();
    for (int i = 0; i < n; i++)
        for (int j = i; j < n; j++) {
            int freq[26] = {0};
            for (int k = i; k <= j; k++) freq[s[k] - 97]++;
            int hi = 0, lo = INT_MAX;
            for (int f : freq)
                if (f > 0) {
                    hi = max(hi, f);
                    lo = min(lo, f);
                }
            total += hi - lo;
        }
    return total;
}
