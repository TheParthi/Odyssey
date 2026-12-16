TreeNode* solve(TreeNode* tree, int key) {
    TreeNode* parent = nullptr;
    TreeNode* node = tree;
    while (node && node->val != key) {
        parent = node;
        node = key < node->val ? node->left : node->right;
    }
    TreeNode* top = tree;
    if (node) {
        if (node->left && node->right) {
            parent = node;
            TreeNode* s = node->right;
            while (s->left) {
                parent = s;
                s = s->left;
            }
            node->val = s->val;
            node = s;
        }
        TreeNode* child = node->left ? node->left : node->right;
        if (parent == nullptr) top = child;
        else if (parent->left == node) parent->left = child;
        else parent->right = child;
    }
    return top;
}
