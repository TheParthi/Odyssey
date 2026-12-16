static void walkGreat(TreeNode* n, int& total) {
    if (n == nullptr) return;
    walkGreat(n->right, total);
    total += n->val;
    n->val = total;
    walkGreat(n->left, total);
}

TreeNode* solve(TreeNode* root) {
    int total = 0;
    walkGreat(root, total);
    return root;
}
