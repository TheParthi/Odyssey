bool solve(string& s1, string& s2) {
    size_t m = s1.size();
    string key = s1;
    sort(key.begin(), key.end());
    for (size_t i = 0; i + m <= s2.size(); i++) {
        string w = s2.substr(i, m);
        sort(w.begin(), w.end());
        if (w == key) return true;
    }
    return false;
}
