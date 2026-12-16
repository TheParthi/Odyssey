string findPath(TreeNode* node, TreeNode* leaf, bool& ok) {
    ok = false;
    if (node == nullptr) return "";
    if (node == leaf) { ok = true; return to_string(node->val); }
    string below = findPath(node->left, leaf, ok);
    if (!ok) below = findPath(node->right, leaf, ok);
    if (!ok) return "";
    return to_string(node->val) + "->" + below;
}

vector<string> solve(TreeNode* root) {
    vector<TreeNode*> leaves;
    function<void(TreeNode*)> collect = [&](TreeNode* node) {
        if (node == nullptr) return;
        if (node->left == nullptr && node->right == nullptr) leaves.push_back(node);
        collect(node->left);
        collect(node->right);
    };
    collect(root);
    vector<string> paths;
    for (auto* leaf : leaves) {
        bool ok;
        paths.push_back(findPath(root, leaf, ok));
    }
    return paths;
}
