static int kthWalk(TreeNode* root, int k, bool leftFirst) {
    vector<TreeNode*> stack;
    TreeNode* node = root;
    int count = 0;
    while (node || !stack.empty()) {
        if (node) {
            stack.push_back(node);
            node = leftFirst ? node->left : node->right;
        } else {
            node = stack.back(); stack.pop_back();
            if (++count == k) return node->val;
            node = leftFirst ? node->right : node->left;
        }
    }
    return -1;
}

vector<int> solve(TreeNode* tree, int k) {
    return {kthWalk(tree, k, true), kthWalk(tree, k, false)};
}
