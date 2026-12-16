vector<int> solve(TreeNode* tree) {
    int mn = tree->val, mx = tree->val;
    vector<TreeNode*> st{tree};
    while (!st.empty()) {
        TreeNode* node = st.back();
        st.pop_back();
        mn = min(mn, node->val);
        mx = max(mx, node->val);
        if (node->left) st.push_back(node->left);
        if (node->right) st.push_back(node->right);
    }
    return {mn, mx};
}
