static void go(vector<string>& s, int i, int j) {
    if (i >= j) return;
    swap(s[i], s[j]);
    go(s, i + 1, j - 1);
}

vector<string> solve(vector<string>& s) {
    go(s, 0, (int)s.size() - 1);
    return s;
}
