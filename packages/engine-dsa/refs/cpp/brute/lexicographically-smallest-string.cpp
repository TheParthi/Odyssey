string solve(string& s) {
    set<char> distinct(s.begin(), s.end());
    vector<char> need(distinct.begin(), distinct.end());
    size_t start = 0;
    string out;
    while (!need.empty()) {
        for (size_t idx = 0; idx < need.size(); idx++) {
            char c = need[idx];
            size_t at = s.find(c, start);
            if (at == string::npos) continue;
            string rest = s.substr(at);
            bool all = true;
            for (char x : need) {
                if (rest.find(x) == string::npos) { all = false; break; }
            }
            if (all) {
                out += c;
                need.erase(need.begin() + idx);
                start = at + 1;
                break;
            }
        }
    }
    return out;
}
