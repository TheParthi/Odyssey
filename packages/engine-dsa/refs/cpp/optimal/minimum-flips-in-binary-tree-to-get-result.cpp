static pair<int, int> cost(TreeNode* node) {
    if (node->val <= 1) return node->val == 1 ? make_pair(1, 0) : make_pair(0, 1);
    if (node->val == 5) {
        auto o = cost(node->left == nullptr ? node->right : node->left);
        return {o.second, o.first};
    }
    auto l = cost(node->left), r = cost(node->right);
    if (node->val == 2) return {l.first + r.first, min({l.second + r.second, l.first + r.second, l.second + r.first})};
    if (node->val == 3) return {min({l.first + r.first, l.first + r.second, l.second + r.first}), l.second + r.second};
    return {min(l.first + r.first, l.second + r.second), min(l.first + r.second, l.second + r.first)};
}

int solve(TreeNode* root, bool result) {
    auto b = cost(root);
    return result ? b.second : b.first;
}
