TreeNode* solve(TreeNode* root) {
    if (root == nullptr) return nullptr;
    TreeNode* left = solve(root->right);
    TreeNode* right = solve(root->left);
    TreeNode* copy = new TreeNode(root->val);
    copy->id = root->id;
    copy->left = left;
    copy->right = right;
    return copy;
}
