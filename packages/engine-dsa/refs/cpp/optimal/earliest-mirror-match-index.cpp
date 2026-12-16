int solve(string& s) {
    int i = 0, j = (int)s.size() - 1;
    while (i <= j) {
        if (s[i] == s[j]) return i;
        i++;
        j--;
    }
    return -1;
}
