string solve(TreeNode* root, int k) {
    TreeNode* node = root;
    int pos = k;
    while (node->len != 0) {
        int leftSize = 0;
        if (node->left != nullptr) leftSize = node->left->len == 0 ? (int)node->left->val.size() : node->left->len;
        if (pos <= leftSize) node = node->left;
        else { pos -= leftSize; node = node->right; }
    }
    return string(1, node->val[pos - 1]);
}
