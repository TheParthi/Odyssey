string solve(string& s) {
    int bestStart = 0, bestLen = 0, start = 0, n = s.size();
    for (int i = 0; i <= n; i++) {
        if (i == n || s[i] == ' ') {
            int len = i - start;
            if (len > bestLen) { bestStart = start; bestLen = len; }
            start = i + 1;
        }
    }
    return s.substr(bestStart, bestLen);
}
