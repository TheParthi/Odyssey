string solve(string& s) {
    int start = 0, len = 1, n = s.size();
    for (int c = 0; c < 2 * n - 1; c++) {
        int lo = c / 2, hi = lo + c % 2;
        while (lo >= 0 && hi < n && s[lo] == s[hi]) { lo--; hi++; }
        if (hi - lo - 1 > len) { start = lo + 1; len = hi - lo - 1; }
    }
    return s.substr(start, len);
}
