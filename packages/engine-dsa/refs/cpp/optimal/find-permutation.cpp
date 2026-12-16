vector<int> solve(string& s) {
    int n = s.size() + 1;
    vector<int> perm(n);
    for (int v = 0; v < n; v++) perm[v] = v + 1;
    int i = 0;
    while (i < (int)s.size()) {
        if (s[i] == 'I') { i++; continue; }
        int j = i;
        while (j < (int)s.size() && s[j] == 'D') j++;
        reverse(perm.begin() + i, perm.begin() + j + 1);
        i = j;
    }
    return perm;
}
