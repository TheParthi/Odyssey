static TreeNode* buildBst(vector<int>& preorder, size_t& i, long long bound) {
    if (i == preorder.size() || preorder[i] > bound) return nullptr;
    TreeNode* node = new TreeNode(preorder[i++]);
    node->left = buildBst(preorder, i, node->val);
    node->right = buildBst(preorder, i, bound);
    return node;
}

TreeNode* solve(vector<int>& preorder) {
    size_t i = 0;
    return buildBst(preorder, i, LLONG_MAX);
}
