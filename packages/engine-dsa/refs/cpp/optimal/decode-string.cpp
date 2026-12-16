string solve(string& s) {
    vector<int> counts;
    vector<string> parts;
    string cur;
    int k = 0;
    for (char c : s) {
        if (c >= '0' && c <= '9') k = k * 10 + (c - '0');
        else if (c == '[') { counts.push_back(k); parts.push_back(cur); cur = ""; k = 0; }
        else if (c == ']') {
            string rep;
            int t = counts.back(); counts.pop_back();
            for (int i = 0; i < t; i++) rep += cur;
            cur = parts.back() + rep; parts.pop_back();
        } else cur += c;
    }
    return cur;
}
