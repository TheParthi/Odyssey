static bool winsWGM(vector<string>* lists[2], const string& word, int player, unordered_map<string, bool>& memo) {
    auto it = memo.find(word);
    if (it != memo.end()) return it->second;
    bool result = false;
    for (const string& w : *lists[player]) {
        if (w > word && (w[0] == word[0] || w[0] == word[0] + 1)) {
            if (!winsWGM(lists, w, 1 - player, memo)) { result = true; break; }
        }
    }
    memo[word] = result;
    return result;
}

bool solve(vector<string>& a, vector<string>& b) {
    vector<string>* lists[2] = {&a, &b};
    unordered_map<string, bool> memo;
    return !winsWGM(lists, a[0], 1, memo);
}
