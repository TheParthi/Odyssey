int solve(string& s) {
    vector<string> parts;
    string cur;
    for (char ch : s) {
        if (ch >= '0' && ch <= '9') {
            cur += ch;
        } else if (!cur.empty()) {
            parts.push_back(cur);
            cur.clear();
        }
    }
    if (!cur.empty()) parts.push_back(cur);
    long long total = 0;
    for (const string& p : parts) total += stoll(p);
    return (int)total;
}
