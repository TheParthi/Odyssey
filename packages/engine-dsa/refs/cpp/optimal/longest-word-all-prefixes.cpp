struct PrefixNode {
    map<char, PrefixNode*> next;
    bool end = false;
};

string solve(vector<string>& words) {
    PrefixNode* root = new PrefixNode();
    for (auto& w : words) {
        PrefixNode* node = root;
        for (char ch : w) {
            if (!node->next.count(ch)) node->next[ch] = new PrefixNode();
            node = node->next[ch];
        }
        node->end = true;
    }
    string best;
    for (auto& w : words) {
        PrefixNode* node = root;
        bool ok = true;
        for (char ch : w) {
            node = node->next[ch];
            if (!node->end) { ok = false; break; }
        }
        if (!ok) continue;
        if (w.size() > best.size() || (w.size() == best.size() && w < best)) best = w;
    }
    return best.empty() ? "None" : best;
}
