TreeNode* solve(TreeNode* tree) {
    TreeNode* cur = tree;
    while (cur) {
        if (cur->left) {
            TreeNode* last = cur->left;
            while (last->right) last = last->right;
            last->right = cur->right;
            cur->right = cur->left;
            cur->left = nullptr;
        }
        cur = cur->right;
    }
    return tree;
}
