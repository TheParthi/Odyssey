int solve(string& s) {
    vector<string> words;
    string cur;
    for (size_t i = 0; i < s.size(); i++) {
        if (s[i] == ' ') {
            if (!cur.empty()) words.push_back(cur);
            cur.clear();
        } else {
            cur += s[i];
        }
    }
    if (!cur.empty()) words.push_back(cur);
    return (int) words.size();
}
