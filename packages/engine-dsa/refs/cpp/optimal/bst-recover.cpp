static void walkRecover(TreeNode* node, TreeNode*& prev, TreeNode*& first, TreeNode*& middle, TreeNode*& last) {
    if (node == nullptr) return;
    walkRecover(node->left, prev, first, middle, last);
    if (prev && prev->val > node->val) {
        if (first == nullptr) {
            first = prev;
            middle = node;
        } else {
            last = node;
        }
    }
    prev = node;
    walkRecover(node->right, prev, first, middle, last);
}

TreeNode* solve(TreeNode* tree) {
    TreeNode *prev = nullptr, *first = nullptr, *middle = nullptr, *last = nullptr;
    walkRecover(tree, prev, first, middle, last);
    TreeNode* second = last ? last : middle;
    swap(first->val, second->val);
    return tree;
}
