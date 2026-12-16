bool solve(string& s, string& t) {
    string a = s, b = t;
    sort(a.begin(), a.end());
    sort(b.begin(), b.end());
    return a == b;
}
