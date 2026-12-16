bool solve(string& word, string& abbr) {
    long long i = 0, j = 0, n = word.size(), m = abbr.size();
    while (i < n && j < m) {
        char c = abbr[j];
        if (c >= '0' && c <= '9') {
            if (c == '0') return false;
            long long num = 0;
            while (j < m && abbr[j] >= '0' && abbr[j] <= '9') {
                num = min(num * 10 + (abbr[j] - '0'), 1LL << 40);
                j++;
            }
            i = min(i + num, n + 1);
        } else {
            if (word[i] != c) return false;
            i++; j++;
        }
    }
    return i == n && j == m;
}
