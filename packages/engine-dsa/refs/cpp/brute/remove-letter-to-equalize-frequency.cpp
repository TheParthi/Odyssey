bool solve(string& word) {
    for (size_t i = 0; i < word.size(); i++) {
        string rest = word.substr(0, i) + word.substr(i + 1);
        map<char, int> count;
        for (char ch : rest) count[ch]++;
        set<int> sizes;
        for (auto& [ch, c] : count) sizes.insert(c);
        if (sizes.size() == 1) return true;
    }
    return false;
}
