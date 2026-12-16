TreeNode* solve(TreeNode* root) {
    TreeNode *cur = root, *prev = nullptr, *prevRight = nullptr;
    while (cur != nullptr) {
        TreeNode *next = cur->left, *keep = cur->right;
        cur->left = prevRight;
        cur->right = prev;
        prevRight = keep;
        prev = cur;
        cur = next;
    }
    return prev;
}
