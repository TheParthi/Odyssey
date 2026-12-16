string solve(string& s) {
    for (int end = s.size(); end > 1; end--) {
        int lo = 0, hi = end - 1;
        while (lo < hi && s[lo] == s[hi]) {
            lo++;
            hi--;
        }
        if (lo >= hi) {
            string add = s.substr(end);
            reverse(add.begin(), add.end());
            return add + s;
        }
    }
    string add = s.size() > 0 ? s.substr(1) : "";
    reverse(add.begin(), add.end());
    return add + s;
}
