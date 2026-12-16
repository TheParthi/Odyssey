TreeNode* solve(TreeNode* root) {
    TreeNode* leftmost = root;
    while (leftmost != nullptr && leftmost->left != nullptr) {
        TreeNode* cur = leftmost;
        while (cur != nullptr) {
            cur->left->next = cur->right;
            if (cur->next != nullptr) cur->right->next = cur->next->left;
            cur = cur->next;
        }
        leftmost = leftmost->left;
    }
    return root;
}
