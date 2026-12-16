struct TrieCountNode {
    map<char, TrieCountNode*> next;
    int pass = 0;
    int end = 0;
};

vector<int> solve(vector<vector<string>>& ops) {
    TrieCountNode* root = new TrieCountNode();
    vector<int> out;
    for (auto& op : ops) {
        const string& kind = op[0];
        const string& word = op[1];
        bool insert = kind == "insert";
        TrieCountNode* node = root;
        for (char ch : word) {
            auto it = node->next.find(ch);
            if (it == node->next.end()) {
                if (!insert) { node = nullptr; break; }
                node->next[ch] = new TrieCountNode();
            }
            node = node->next[ch];
            if (insert) node->pass++;
        }
        if (insert) node->end++;
        else if (kind == "count") out.push_back(node ? node->end : 0);
        else if (kind == "starts") out.push_back(node ? node->pass : 0);
        else if (node && node->end > 0) {
            node = root;
            for (char ch : word) {
                node = node->next[ch];
                node->pass--;
            }
            node->end--;
        }
    }
    return out;
}
