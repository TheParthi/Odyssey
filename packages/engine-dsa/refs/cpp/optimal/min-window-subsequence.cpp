string solve(string& s1, string& s2) {
    string best;
    int i = 0, n = s1.size(), m = s2.size();
    while (i < n) {
        int p = 0;
        while (i < n && p < m) {
            if (s1[i] == s2[p]) p++;
            i++;
        }
        if (p < m) break;
        int end = i - 1, start = end;
        p = m - 1;
        while (p >= 0) {
            if (s1[start] == s2[p]) p--;
            start--;
        }
        start++;
        if (best.empty() || end - start + 1 < (int)best.size()) best = s1.substr(start, end - start + 1);
        i = start + 1;
    }
    return best;
}
