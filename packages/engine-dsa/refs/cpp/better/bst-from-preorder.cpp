static TreeNode* buildBP(const vector<int>& pre, unordered_map<int, int>& at, int& i, int lo, int hi) {
    if (lo > hi) return nullptr;
    TreeNode* node = new TreeNode(pre[i++]);
    int mid = at[node->val];
    node->left = buildBP(pre, at, i, lo, mid - 1);
    node->right = buildBP(pre, at, i, mid + 1, hi);
    return node;
}

TreeNode* solve(vector<int>& preorder) {
    vector<int> inorder(preorder);
    sort(inorder.begin(), inorder.end());
    unordered_map<int, int> at;
    for (int j = 0; j < (int)inorder.size(); j++) at[inorder[j]] = j;
    int i = 0;
    return buildBP(preorder, at, i, 0, (int)inorder.size() - 1);
}
