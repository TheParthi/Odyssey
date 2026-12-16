static string revStr(const string& t) {
    if (t.size() <= 1) return t;
    return revStr(t.substr(1)) + t[0];
}

string solve(string& s) {
    return revStr(s);
}
