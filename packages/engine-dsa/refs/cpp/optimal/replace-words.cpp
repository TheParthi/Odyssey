string solve(vector<string>& dictionary, string& sentence) {
    vector<string> words{""};
    for (char c : sentence) { if (c == ' ') words.push_back(""); else words.back() += c; }
    vector<map<char, int>> trie(1);
    vector<bool> end(1, false);
    for (auto& r : dictionary) {
        int node = 0;
        for (char c : r) {
            auto it = trie[node].find(c);
            int nx;
            if (it == trie[node].end()) { nx = trie.size(); trie[node][c] = nx; trie.push_back({}); end.push_back(false); }
            else nx = it->second;
            node = nx;
        }
        end[node] = true;
    }
    string out;
    for (size_t i = 0; i < words.size(); i++) {
        int node = 0;
        for (size_t k = 0; k < words[i].size(); k++) {
            auto it = trie[node].find(words[i][k]);
            if (it == trie[node].end()) break;
            node = it->second;
            if (end[node]) { words[i] = words[i].substr(0, k + 1); break; }
        }
        if (i) out += ' ';
        out += words[i];
    }
    return out;
}
