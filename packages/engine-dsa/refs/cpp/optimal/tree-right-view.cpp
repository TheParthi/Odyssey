static void walk(TreeNode* node, int depth, vector<int>& out) {
    if (node == nullptr) return;
    if (depth == (int)out.size()) out.push_back(node->val);
    walk(node->right, depth + 1, out);
    walk(node->left, depth + 1, out);
}

vector<int> solve(TreeNode* tree) {
    vector<int> out;
    walk(tree, 0, out);
    return out;
}
