bool solve(string& s) {
    string back;
    for (int i = (int)s.size() - 1; i >= 0; i--) back += s[i];
    return back == s;
}
