vector<string> solve(vector<string>& s) {
    vector<string> out;
    for (int i = (int)s.size() - 1; i >= 0; i--) out.push_back(s[i]);
    for (size_t i = 0; i < s.size(); i++) s[i] = out[i];
    return s;
}
