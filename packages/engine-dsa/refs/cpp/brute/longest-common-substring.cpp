static int lcsRun(const string& a, const string& b, int i, int j) {
    if (i == 0 || j == 0 || a[i - 1] != b[j - 1]) return 0;
    return 1 + lcsRun(a, b, i - 1, j - 1);
}

int solve(string& str1, string& str2) {
    int best = 0;
    for (int i = 1; i <= (int)str1.size(); i++)
        for (int j = 1; j <= (int)str2.size(); j++) best = max(best, lcsRun(str1, str2, i, j));
    return best;
}
