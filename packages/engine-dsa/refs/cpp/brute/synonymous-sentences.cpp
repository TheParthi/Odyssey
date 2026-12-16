vector<string> solve(vector<vector<string>>& synonyms, string& text) {
    set<string> seen = {text};
    vector<string> queue = {text};
    size_t head = 0;
    while (head < queue.size()) {
        string cur = queue[head++];
        vector<string> words;
        string w;
        for (char ch : cur) { if (ch == ' ') { words.push_back(w); w.clear(); } else w.push_back(ch); }
        words.push_back(w);
        for (size_t i = 0; i < words.size(); i++) {
            for (auto& p : synonyms) {
                string other = words[i] == p[0] ? p[1] : words[i] == p[1] ? p[0] : "";
                if (other.empty()) continue;
                string next;
                for (size_t k = 0; k < words.size(); k++) { if (k) next += ' '; next += k == i ? other : words[k]; }
                if (!seen.count(next)) { seen.insert(next); queue.push_back(next); }
            }
        }
    }
    return vector<string>(seen.begin(), seen.end());
}
