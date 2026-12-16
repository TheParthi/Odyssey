vector<int> solve(TreeNode* tree) {
    if (tree == nullptr) return {};
    auto isLeaf = [](TreeNode* n) { return !n->left && !n->right; };
    vector<TreeNode*> all{tree};
    for (TreeNode* cur = tree->left; cur; cur = cur->left ? cur->left : cur->right) all.push_back(cur);
    vector<TreeNode*> st{tree};
    while (!st.empty()) {
        TreeNode* node = st.back();
        st.pop_back();
        if (isLeaf(node)) all.push_back(node);
        if (node->right) st.push_back(node->right);
        if (node->left) st.push_back(node->left);
    }
    vector<TreeNode*> rightEdge;
    for (TreeNode* cur = tree->right; cur; cur = cur->right ? cur->right : cur->left) rightEdge.push_back(cur);
    all.insert(all.end(), rightEdge.rbegin(), rightEdge.rend());
    set<TreeNode*> seen;
    vector<int> out;
    for (TreeNode* node : all) {
        if (!seen.insert(node).second) continue;
        out.push_back(node->val);
    }
    return out;
}
