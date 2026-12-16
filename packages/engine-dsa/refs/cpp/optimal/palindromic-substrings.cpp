int solve(string& s) {
    int n = s.size(), count = 0;
    for (int c = 0; c < 2 * n - 1; c++) {
        int lo = c / 2, hi = lo + (c % 2);
        while (lo >= 0 && hi < n && s[lo] == s[hi]) {
            count++;
            lo--;
            hi++;
        }
    }
    return count;
}
