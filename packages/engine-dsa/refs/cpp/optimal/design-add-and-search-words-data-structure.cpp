struct DNode { DNode* next[26] = {}; bool end = false; };
static bool dSearch(DNode* n, const string& w, int i) {
    if (!n) return false;
    if (i == (int)w.size()) return n->end;
    char c = w[i];
    if (c != '.') return dSearch(n->next[c - 'a'], w, i + 1);
    for (DNode* k : n->next) if (k && dSearch(k, w, i + 1)) return true;
    return false;
}
vector<optional<bool>> solve(vector<vector<string>>& ops) {
    DNode* root = new DNode();
    vector<optional<bool>> out;
    for (auto& op : ops) {
        const string& w = op[1];
        if (op[0] == "add") {
            DNode* n = root;
            for (char c : w) { if (!n->next[c - 'a']) n->next[c - 'a'] = new DNode(); n = n->next[c - 'a']; }
            n->end = true;
            out.push_back(nullopt);
        } else out.push_back(dSearch(root, w, 0));
    }
    return out;
}
