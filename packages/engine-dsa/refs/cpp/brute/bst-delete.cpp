static void walkDel(TreeNode* node, int key, vector<int>& vals) {
    if (!node) return;
    walkDel(node->left, key, vals);
    if (node->val != key) vals.push_back(node->val);
    walkDel(node->right, key, vals);
}

static TreeNode* buildDel(const vector<int>& vals, int lo, int hi) {
    if (lo > hi) return nullptr;
    int mid = (lo + hi) / 2;
    TreeNode* node = new TreeNode(vals[mid]);
    node->left = buildDel(vals, lo, mid - 1);
    node->right = buildDel(vals, mid + 1, hi);
    return node;
}

TreeNode* solve(TreeNode* tree, int key) {
    vector<int> vals;
    walkDel(tree, key, vals);
    return buildDel(vals, 0, (int)vals.size() - 1);
}
