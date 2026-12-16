static void preF(TreeNode* node, vector<TreeNode*>& order) {
    if (!node) return;
    order.push_back(node);
    preF(node->left, order);
    preF(node->right, order);
}

TreeNode* solve(TreeNode* tree) {
    vector<TreeNode*> order;
    preF(tree, order);
    for (size_t i = 0; i < order.size(); i++) {
        order[i]->left = nullptr;
        order[i]->right = i + 1 < order.size() ? order[i + 1] : nullptr;
    }
    return tree;
}
