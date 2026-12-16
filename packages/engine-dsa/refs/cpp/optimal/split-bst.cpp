static pair<TreeNode*, TreeNode*> splitAt(TreeNode* node, int target) {
    if (node == nullptr) return {nullptr, nullptr};
    if (node->val <= target) {
        auto p = splitAt(node->right, target);
        node->right = p.first;
        return {node, p.second};
    }
    auto p = splitAt(node->left, target);
    node->left = p.second;
    return {p.first, node};
}

static vector<optional<int>> levels(TreeNode* top) {
    vector<optional<int>> out;
    vector<TreeNode*> queue = {top};
    for (size_t i = 0; i < queue.size(); i++) {
        TreeNode* c = queue[i];
        if (c == nullptr) { out.push_back(nullopt); continue; }
        out.push_back(c->val);
        queue.push_back(c->left);
        queue.push_back(c->right);
    }
    while (!out.empty() && !out.back().has_value()) out.pop_back();
    return out;
}

vector<vector<optional<int>>> solve(TreeNode* root, int target) {
    auto p = splitAt(root, target);
    return {levels(p.first), levels(p.second)};
}
