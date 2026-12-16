static string scsRec(const string& x, const string& y, int i, int j) {
    if (i == 0 || j == 0) return x.substr(0, i) + y.substr(0, j);
    if (x[i - 1] == y[j - 1]) return scsRec(x, y, i - 1, j - 1) + x[i - 1];
    string a = scsRec(x, y, i - 1, j) + x[i - 1];
    string b = scsRec(x, y, i, j - 1) + y[j - 1];
    return a.size() <= b.size() ? a : b;
}

string solve(string& str1, string& str2) {
    return scsRec(str1, str2, str1.size(), str2.size());
}
