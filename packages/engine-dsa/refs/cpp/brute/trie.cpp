vector<bool> solve(vector<vector<string>>& ops) {
    vector<string> words;
    vector<bool> out;
    for (auto& op : ops) {
        const string& kind = op[0];
        const string& word = op[1];
        if (kind == "insert") { words.push_back(word); continue; }
        bool found = false;
        for (const string& w : words) {
            bool hit = kind == "search" ? w == word : w.compare(0, word.size(), word) == 0;
            if (hit) { found = true; break; }
        }
        out.push_back(found);
    }
    return out;
}
