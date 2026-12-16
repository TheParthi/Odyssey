vector<vector<optional<int>>> solve(TreeNode* root, TreeNode* leaf) {
    vector<TreeNode*> path;
    for (TreeNode* node = leaf; node != nullptr; node = node->parent) path.push_back(node);
    for (size_t k = 0; k + 1 < path.size(); k++) {
        TreeNode* node = path[k];
        TreeNode* up = path[k + 1];
        if (up->left == node) up->left = nullptr;
        else up->right = nullptr;
        if (node->left != nullptr) node->right = node->left;
        node->left = up;
        node->parent = k == 0 ? nullptr : path[k - 1];
    }
    root->parent = path.size() >= 2 ? path[path.size() - 2] : nullptr;
    auto v = [](TreeNode* t) { return t == nullptr ? optional<int>() : optional<int>(t->val); };
    vector<vector<optional<int>>> out;
    deque<TreeNode*> queue = {leaf};
    while (!queue.empty()) {
        TreeNode* n = queue.front();
        queue.pop_front();
        out.push_back({n->val, v(n->left), v(n->right), v(n->parent)});
        if (n->left != nullptr) queue.push_back(n->left);
        if (n->right != nullptr) queue.push_back(n->right);
    }
    return out;
}
