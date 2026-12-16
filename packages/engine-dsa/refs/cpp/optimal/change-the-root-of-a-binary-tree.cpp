vector<vector<optional<int>>> solve(TreeNode* root, TreeNode* leaf) {
    TreeNode* cur = leaf;
    TreeNode* below = nullptr;
    while (cur != root) {
        TreeNode* up = cur->parent;
        if (up->left == cur) up->left = nullptr;
        else up->right = nullptr;
        if (cur->left != nullptr) cur->right = cur->left;
        cur->left = up;
        cur->parent = below;
        below = cur;
        cur = up;
    }
    root->parent = below;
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
