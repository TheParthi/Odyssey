string solve(string& s) {
    string cs = s;
    sort(cs.begin(), cs.end());
    int n = cs.size(), m = n / 2, i = m, j = m;
    if (cs[m] == cs[m - 1]) {
        while (i < n && cs[i] == cs[i - 1]) i++;
        while (j < n && cs[j] == cs[n - 1 - j]) {
            if (i >= n) return "-1";
            swap(cs[i], cs[j]);
            i++;
            j++;
        }
    }
    return cs;
}
