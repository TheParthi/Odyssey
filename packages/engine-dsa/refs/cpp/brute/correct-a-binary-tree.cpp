static int depthOf(TreeNode* root, TreeNode* target) {
    vector<TreeNode*> level{root};
    int depth = 0;
    while (find(level.begin(), level.end(), target) == level.end()) {
        vector<TreeNode*> next;
        for (TreeNode* n : level) {
            if (n->left) next.push_back(n->left);
            if (n->right) next.push_back(n->right);
        }
        level = next;
        depth++;
    }
    return depth;
}

static TreeNode* cutBad(TreeNode* node, TreeNode* root) {
    if (node == nullptr) return nullptr;
    int gap = node->right == nullptr ? -1 : depthOf(root, node->right) - depthOf(root, node);
    if (gap == 0) return nullptr;
    node->left = cutBad(node->left, root);
    node->right = cutBad(node->right, root);
    return node;
}

TreeNode* solve(TreeNode* root) {
    return cutBad(root, root);
}
