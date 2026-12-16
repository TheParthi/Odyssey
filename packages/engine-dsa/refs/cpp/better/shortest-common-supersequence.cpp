static string scsRec(const string& x, const string& y, vector<vector<string>>& memo, vector<vector<char>>& seen, int i, int j) {
    if (i == 0 || j == 0) return x.substr(0, i) + y.substr(0, j);
    if (seen[i][j]) return memo[i][j];
    string r;
    if (x[i - 1] == y[j - 1]) {
        r = scsRec(x, y, memo, seen, i - 1, j - 1) + x[i - 1];
    } else {
        string a = scsRec(x, y, memo, seen, i - 1, j) + x[i - 1];
        string b = scsRec(x, y, memo, seen, i, j - 1) + y[j - 1];
        r = a.size() <= b.size() ? a : b;
    }
    seen[i][j] = 1;
    return memo[i][j] = r;
}

string solve(string& str1, string& str2) {
    vector<vector<string>> memo(str1.size() + 1, vector<string>(str2.size() + 1));
    vector<vector<char>> seen(str1.size() + 1, vector<char>(str2.size() + 1, 0));
    return scsRec(str1, str2, memo, seen, str1.size(), str2.size());
}
