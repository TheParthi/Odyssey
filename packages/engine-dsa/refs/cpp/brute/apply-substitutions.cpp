string solve(vector<vector<string>>& replacements, string& text) {
    map<string, string> value;
    for (auto& r : replacements) value[r[0]] = r[1];
    string s = text;
    size_t at = s.find('%');
    while (at != string::npos) {
        string key = s.substr(at + 1, 1);
        s = s.substr(0, at) + value[key] + s.substr(at + 3);
        at = s.find('%');
    }
    return s;
}
