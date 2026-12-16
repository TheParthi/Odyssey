string solve(vector<string>& words, int k) {
    vector<pair<char, char>> rules;
    for (size_t i = 0; i < words.size(); i++) {
        for (size_t j = i + 1; j < words.size(); j++) {
            const string& s = words[i];
            const string& t = words[j];
            size_t p = 0;
            while (p < s.size() && p < t.size() && s[p] == t[p]) p++;
            if (p < s.size() && p < t.size()) rules.push_back({s[p], t[p]});
            else if (s.size() > t.size()) return "";
        }
    }
    set<char> placed;
    string order;
    while ((int)order.size() < k) {
        char pick = 0;
        for (int c = 0; c < k && pick == 0; c++) {
            char ch = 'a' + c;
            if (placed.count(ch)) continue;
            bool ok = true;
            for (auto& [x, y] : rules) if (y == ch && !placed.count(x)) { ok = false; break; }
            if (ok) pick = ch;
        }
        if (pick == 0) return "";
        placed.insert(pick);
        order += pick;
    }
    return order;
}
