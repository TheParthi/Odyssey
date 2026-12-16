static TreeNode* cloneTree(TreeNode* node, unordered_map<TreeNode*, TreeNode*>& twins) {
    if (node == nullptr) return nullptr;
    auto it = twins.find(node);
    if (it != twins.end()) return it->second;
    TreeNode* t = new TreeNode(node->val);
    twins[node] = t;
    t->left = cloneTree(node->left, twins);
    t->right = cloneTree(node->right, twins);
    t->random = cloneTree(node->random, twins);
    return t;
}

vector<vector<int>> solve(TreeNode* root) {
    unordered_map<TreeNode*, TreeNode*> twins;
    TreeNode* copy = cloneTree(root, twins);
    vector<TreeNode*> order;
    unordered_map<TreeNode*, int> idx;
    if (copy != nullptr) order.push_back(copy);
    for (size_t k = 0; k < order.size(); k++) {
        TreeNode* n = order[k];
        idx[n] = k;
        if (n->left) order.push_back(n->left);
        if (n->right) order.push_back(n->right);
    }
    auto at = [&](TreeNode* p) { if (p == nullptr) return -1; auto it = idx.find(p); return it == idx.end() ? -1 : it->second; };
    vector<vector<int>> out;
    for (TreeNode* n : order) out.push_back({n->val, at(n->left), at(n->right), at(n->random)});
    return out;
}
