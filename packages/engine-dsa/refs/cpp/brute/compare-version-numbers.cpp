static vector<long long> revisions(const string& v) {
    vector<long long> out;
    long long cur = 0;
    for (char ch : v) {
        if (ch == '.') {
            out.push_back(cur);
            cur = 0;
        } else {
            cur = cur * 10 + (ch - '0');
        }
    }
    out.push_back(cur);
    return out;
}

int solve(string& version1, string& version2) {
    vector<long long> a = revisions(version1);
    vector<long long> b = revisions(version2);
    size_t len = max(a.size(), b.size());
    for (size_t k = 0; k < len; k++) {
        long long x = k < a.size() ? a[k] : 0;
        long long y = k < b.size() ? b[k] : 0;
        if (x < y) {
            return -1;
        }
        if (x > y) {
            return 1;
        }
    }
    return 0;
}
