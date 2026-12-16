int solve(string& s) {
    int n = s.size();
    string rev = "";
    for (int k = n - 1; k >= 0; k--) rev += s[k];
    for (int i = 0; i < n; i++) {
        if (s[i] == rev[i]) return i;
    }
    return -1;
}
