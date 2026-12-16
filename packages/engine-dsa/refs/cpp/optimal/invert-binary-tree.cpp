TreeNode* solve(TreeNode* root) {
    if (!root) return nullptr;
    TreeNode* l = solve(root->left);
    root->left = solve(root->right);
    root->right = l;
    return root;
}
