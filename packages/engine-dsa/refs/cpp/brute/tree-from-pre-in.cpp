static TreeNode* buildPI(vector<int>& pre, vector<int>& in, int& next, int lo, int hi) {
    if (lo > hi) return nullptr;
    int val = pre[next++];
    TreeNode* node = new TreeNode(val);
    int mid = lo;
    while (in[mid] != val) mid++;
    node->left = buildPI(pre, in, next, lo, mid - 1);
    node->right = buildPI(pre, in, next, mid + 1, hi);
    return node;
}

TreeNode* solve(vector<int>& preorder, vector<int>& inorder) {
    int next = 0;
    return buildPI(preorder, inorder, next, 0, (int)inorder.size() - 1);
}
