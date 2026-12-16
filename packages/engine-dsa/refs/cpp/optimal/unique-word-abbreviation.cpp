struct ValidWordAbbr {
    unordered_map<string, unordered_set<string>> groups;
    ValidWordAbbr(vector<string>& dictionary) { for (auto& w : dictionary) groups[abbr(w)].insert(w); }
    static string abbr(const string& w) {
        if (w.size() <= 2) return w;
        return string(1, w[0]) + to_string(w.size() - 2) + w.back();
    }
    bool isUnique(const string& word) {
        auto it = groups.find(abbr(word));
        if (it == groups.end()) return true;
        return it->second.size() == 1 && it->second.count(word);
    }
};

vector<bool> solve(vector<string>& dictionary, vector<string>& queries) {
    ValidWordAbbr checker(dictionary);
    vector<bool> out;
    for (auto& w : queries) out.push_back(checker.isUnique(w));
    return out;
}
