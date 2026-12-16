int solve(TreeNode* root) {
    vector<TreeNode*> nodes;
    vector<int> parent;
    if (root) { nodes.push_back(root); parent.push_back(-1); }
    for (size_t i = 0; i < nodes.size(); i++) {
        if (nodes[i]->left) { nodes.push_back(nodes[i]->left); parent.push_back(i); }
        if (nodes[i]->right) { nodes.push_back(nodes[i]->right); parent.push_back(i); }
    }
    int n = nodes.size();
    int best = n;
    for (long long mask = 0; mask < (1LL << n); mask++) {
        int cams = __builtin_popcountll(mask);
        if (cams >= best) continue;
        bool ok = true;
        for (int v = 0; v < n && ok; v++) {
            int p = parent[v];
            bool watched = ((mask >> v) & 1) || (p >= 0 && ((mask >> p) & 1));
            for (int c = 0; c < n && !watched; c++) if (parent[c] == v && ((mask >> c) & 1)) watched = true;
            if (!watched) ok = false;
        }
        if (ok) best = cams;
    }
    return best;
}
