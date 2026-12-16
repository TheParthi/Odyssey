vector<int> solve(vector<vector<string>>& ops) {
    vector<string> words;
    vector<int> out;
    for (auto& op : ops) {
        const string& kind = op[0];
        const string& word = op[1];
        if (kind == "insert") {
            words.push_back(word);
            continue;
        }
        if (kind == "erase") {
            auto it = find(words.begin(), words.end(), word);
            if (it != words.end()) words.erase(it);
            continue;
        }
        int count = 0;
        for (auto& w : words)
            if (kind == "count" ? w == word : w.compare(0, word.size(), word) == 0 && w.size() >= word.size()) count++;
        out.push_back(count);
    }
    return out;
}
