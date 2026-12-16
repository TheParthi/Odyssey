static TreeNode* buildPreIn(vector<int>& preorder, unordered_map<int, int>& where, int& next, int lo, int hi) {
    if (lo > hi) return nullptr;
    int val = preorder[next++];
    TreeNode* node = new TreeNode(val);
    int mid = where[val];
    node->left = buildPreIn(preorder, where, next, lo, mid - 1);
    node->right = buildPreIn(preorder, where, next, mid + 1, hi);
    return node;
}

TreeNode* solve(vector<int>& preorder, vector<int>& inorder) {
    unordered_map<int, int> where;
    for (int i = 0; i < (int)inorder.size(); i++) where[inorder[i]] = i;
    int next = 0;
    return buildPreIn(preorder, where, next, 0, (int)inorder.size() - 1);
}
