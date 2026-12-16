struct GNode { int val; vector<GNode*> nb; GNode(int v) : val(v) {} };

static GNode* cloneG(GNode* node, unordered_map<int, GNode*>& copies) {
    auto it = copies.find(node->val);
    if (it != copies.end()) return it->second;
    GNode* c = new GNode(node->val);
    copies[node->val] = c;
    for (GNode* x : node->nb) c->nb.push_back(cloneG(x, copies));
    return c;
}

vector<vector<int>> solve(int n, vector<vector<int>>& edges) {
    if (n == 0) return {};
    vector<GNode*> nodes;
    for (int v = 0; v < n; v++) nodes.push_back(new GNode(v));
    for (auto& e : edges) { nodes[e[0]]->nb.push_back(nodes[e[1]]); nodes[e[1]]->nb.push_back(nodes[e[0]]); }
    unordered_map<int, GNode*> copies;
    GNode* root = cloneG(nodes[0], copies);
    vector<vector<int>> out(n);
    int mx = -1;
    deque<GNode*> q = {root};
    unordered_set<int> seen = {root->val};
    while (!q.empty()) {
        GNode* cur = q.front(); q.pop_front();
        for (GNode* x : cur->nb) out[cur->val].push_back(x->val);
        mx = max(mx, cur->val);
        for (GNode* x : cur->nb) if (seen.insert(x->val).second) q.push_back(x);
    }
    out.resize(mx + 1);
    return out;
}
