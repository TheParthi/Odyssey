string solve(string& s) {
    int n = (int)s.size();
    int count[26] = {};
    string out(n, ' ');
    for (char c : s) count[c - 'a']++;
    int top = 0;
    for (int c = 1; c < 26; c++) if (count[c] > count[top]) top = c;
    if (count[top] > (n + 1) / 2) return "";
    int pos = 0;
    while (count[top] > 0) {
        out[pos] = (char)('a' + top);
        count[top]--;
        pos += 2;
    }
    for (int c = 0; c < 26; c++) {
        while (count[c] > 0) {
            if (pos >= n) pos = 1;
            out[pos] = (char)('a' + c);
            count[c]--;
            pos += 2;
        }
    }
    return out;
}
