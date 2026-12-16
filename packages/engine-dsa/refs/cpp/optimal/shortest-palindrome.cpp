string solve(string& s) {
    string rev(s.rbegin(), s.rend());
    string t = s + "#" + rev;
    vector<int> lps(t.size(), 0);
    int len = 0;
    for (size_t i = 1; i < t.size();) {
        if (t[i] == t[len]) {
            lps[i++] = ++len;
        } else if (len > 0) {
            len = lps[len - 1];
        } else {
            i++;
        }
    }
    int keep = lps.back();
    string add = s.substr(keep);
    reverse(add.begin(), add.end());
    return add + s;
}
