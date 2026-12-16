static int edRec(const string& a, const string& b, int i, int j) {
    if (i == 0) return j;
    if (j == 0) return i;
    if (a[i - 1] == b[j - 1]) return edRec(a, b, i - 1, j - 1);
    return 1 + min({edRec(a, b, i, j - 1), edRec(a, b, i - 1, j), edRec(a, b, i - 1, j - 1)});
}

int solve(string& start, string& target) {
    return edRec(start, target, start.size(), target.size());
}
