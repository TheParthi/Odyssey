static bool pathToNode(TreeNode* node, int target, vector<int>& path) {
    if (node == nullptr) return false;
    path.push_back(node->val);
    if (node->val == target) return true;
    if (pathToNode(node->left, target, path) || pathToNode(node->right, target, path)) return true;
    path.pop_back();
    return false;
}

int solve(TreeNode* root, int p, int q) {
    vector<int> pathP, pathQ;
    pathToNode(root, p, pathP);
    pathToNode(root, q, pathQ);
    size_t shared = 0;
    while (shared < pathP.size() && shared < pathQ.size() && pathP[shared] == pathQ[shared]) shared++;
    return (int)(pathP.size() + pathQ.size() - 2 * shared);
}
