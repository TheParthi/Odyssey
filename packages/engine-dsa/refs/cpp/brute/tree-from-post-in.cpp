static TreeNode* buildPO(vector<int>& post, vector<int>& in, int& next, int lo, int hi) {
    if (lo > hi) return nullptr;
    int val = post[next--];
    TreeNode* node = new TreeNode(val);
    int mid = lo;
    while (in[mid] != val) mid++;
    node->right = buildPO(post, in, next, mid + 1, hi);
    node->left = buildPO(post, in, next, lo, mid - 1);
    return node;
}

TreeNode* solve(vector<int>& inorder, vector<int>& postorder) {
    int next = (int)postorder.size() - 1;
    return buildPO(postorder, inorder, next, 0, (int)inorder.size() - 1);
}
