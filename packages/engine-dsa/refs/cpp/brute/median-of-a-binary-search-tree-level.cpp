static void walkLevel(TreeNode* node, int depth, int level, vector<int>& found) {
    if (node == nullptr) return;
    if (depth == level) found.push_back(node->val);
    walkLevel(node->left, depth + 1, level, found);
    walkLevel(node->right, depth + 1, level, found);
}

int solve(TreeNode* root, int level) {
    vector<int> found;
    walkLevel(root, 0, level, found);
    if (found.empty()) return -1;
    sort(found.begin(), found.end());
    return found[found.size() / 2];
}
