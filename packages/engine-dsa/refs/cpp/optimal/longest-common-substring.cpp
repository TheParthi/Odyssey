int solve(string& str1, string& str2) {
    int m = str2.size();
    vector<int> row(m + 1, 0);
    int best = 0;
    for (size_t i = 1; i <= str1.size(); i++) {
        for (int j = m; j >= 1; j--) {
            row[j] = str1[i - 1] == str2[j - 1] ? row[j - 1] + 1 : 0;
            best = max(best, row[j]);
        }
    }
    return best;
}
