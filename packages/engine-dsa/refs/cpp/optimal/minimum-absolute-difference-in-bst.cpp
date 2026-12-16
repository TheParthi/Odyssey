int solve(TreeNode* root) {
    vector<TreeNode*> st;
    TreeNode* node = root;
    bool hasPrev = false;
    int prev = 0, best = INT_MAX;
    while (node != nullptr || !st.empty()) {
        while (node != nullptr) {
            st.push_back(node);
            node = node->left;
        }
        node = st.back(); st.pop_back();
        if (hasPrev) best = min(best, node->val - prev);
        prev = node->val;
        hasPrev = true;
        node = node->right;
    }
    return best;
}
