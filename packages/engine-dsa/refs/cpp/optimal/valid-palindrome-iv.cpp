bool solve(string& s) {
    int i = 0, j = (int)s.size() - 1, ops = 0;
    while (i < j) {
        if (s[i] != s[j]) ops++;
        if (ops > 2) return false;
        i++;
        j--;
    }
    return true;
}
