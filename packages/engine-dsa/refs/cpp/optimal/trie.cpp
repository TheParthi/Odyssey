struct TrieNode {
    map<char, TrieNode*> next;
    bool end = false;
};

vector<bool> solve(vector<vector<string>>& ops) {
    TrieNode* root = new TrieNode();
    vector<bool> out;
    for (auto& op : ops) {
        const string& kind = op[0];
        const string& word = op[1];
        TrieNode* node = root;
        bool ok = true;
        for (char ch : word) {
            if (!node->next.count(ch)) {
                if (kind != "insert") { ok = false; break; }
                node->next[ch] = new TrieNode();
            }
            node = node->next[ch];
        }
        if (kind == "insert") node->end = true;
        else if (kind == "search") out.push_back(ok && node->end);
        else out.push_back(ok);
    }
    return out;
}
