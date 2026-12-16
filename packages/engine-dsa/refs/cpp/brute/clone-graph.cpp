struct GNode { int val; vector<GNode*> nb; GNode(int v) : val(v) {} };

vector<vector<int>> solve(int n, vector<vector<int>>& edges) {
    if (n == 0) return {};
    vector<GNode*> nodes;
    for (int v = 0; v < n; v++) nodes.push_back(new GNode(v));
    for (auto& e : edges) { nodes[e[0]]->nb.push_back(nodes[e[1]]); nodes[e[1]]->nb.push_back(nodes[e[0]]); }
    vector<GNode*> originals{nodes[0]};
    for (size_t i = 0; i < originals.size(); i++) {
        for (GNode* next : originals[i]->nb) {
            if (find(originals.begin(), originals.end(), next) == originals.end()) originals.push_back(next);
        }
    }
    vector<GNode*> copies;
    for (GNode* cur : originals) copies.push_back(new GNode(cur->val));
    for (size_t i = 0; i < originals.size(); i++) {
        for (GNode* next : originals[i]->nb) {
            size_t j = 0;
            while (originals[j] != next) j++;
            copies[i]->nb.push_back(copies[j]);
        }
    }
    vector<vector<int>> out(n);
    int mx = -1;
    for (GNode* cur : copies) {
        for (GNode* x : cur->nb) out[cur->val].push_back(x->val);
        mx = max(mx, cur->val);
    }
    out.resize(mx + 1);
    return out;
}
