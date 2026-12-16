static TreeNode* buildPostIn(vector<int>& postorder, unordered_map<int, int>& where, int& next, int lo, int hi) {
    if (lo > hi) return nullptr;
    int val = postorder[next--];
    TreeNode* node = new TreeNode(val);
    int mid = where[val];
    node->right = buildPostIn(postorder, where, next, mid + 1, hi);
    node->left = buildPostIn(postorder, where, next, lo, mid - 1);
    return node;
}

TreeNode* solve(vector<int>& inorder, vector<int>& postorder) {
    unordered_map<int, int> where;
    for (int i = 0; i < (int)inorder.size(); i++) where[inorder[i]] = i;
    int next = (int)postorder.size() - 1;
    return buildPostIn(postorder, where, next, 0, (int)inorder.size() - 1);
}
