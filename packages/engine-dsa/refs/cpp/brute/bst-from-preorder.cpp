TreeNode* solve(vector<int>& preorder) {
    TreeNode* root = nullptr;
    for (int v : preorder) {
        if (!root) { root = new TreeNode(v); continue; }
        TreeNode* cur = root;
        while (v < cur->val ? cur->left != nullptr : cur->right != nullptr) cur = v < cur->val ? cur->left : cur->right;
        if (v < cur->val) cur->left = new TreeNode(v);
        else cur->right = new TreeNode(v);
    }
    return root;
}
