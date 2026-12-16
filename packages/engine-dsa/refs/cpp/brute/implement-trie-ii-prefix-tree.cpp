vector<optional<int>> solve(vector<vector<string>>& ops) {
    vector<string> words;
    vector<optional<int>> out;
    for (auto& o : ops) {
        const string& op = o[0];
        const string& w = o[1];
        if (op == "insert") { words.push_back(w); out.push_back(nullopt); }
        else if (op == "erase") { words.erase(find(words.begin(), words.end(), w)); out.push_back(nullopt); }
        else {
            int cnt = 0;
            for (auto& t : words) {
                if (op == "countWordsEqualTo" && t == w) cnt++;
                else if (op == "countWordsStartingWith" && t.compare(0, w.size(), w) == 0 && t.size() >= w.size()) cnt++;
            }
            out.push_back(cnt);
        }
    }
    return out;
}
