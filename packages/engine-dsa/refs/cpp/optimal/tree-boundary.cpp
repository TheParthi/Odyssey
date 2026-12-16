static bool isLeaf(TreeNode* n) { return n->left == nullptr && n->right == nullptr; }

static void leaves(TreeNode* node, vector<int>& out) {
    if (node == nullptr) return;
    if (isLeaf(node)) out.push_back(node->val);
    leaves(node->left, out);
    leaves(node->right, out);
}

vector<int> solve(TreeNode* tree) {
    vector<int> out;
    if (tree == nullptr) return out;
    if (!isLeaf(tree)) out.push_back(tree->val);
    TreeNode* cur = tree->left;
    while (cur) {
        if (!isLeaf(cur)) out.push_back(cur->val);
        cur = cur->left ? cur->left : cur->right;
    }
    leaves(tree, out);
    vector<int> right;
    cur = tree->right;
    while (cur) {
        if (!isLeaf(cur)) right.push_back(cur->val);
        cur = cur->right ? cur->right : cur->left;
    }
    out.insert(out.end(), right.rbegin(), right.rend());
    return out;
}
