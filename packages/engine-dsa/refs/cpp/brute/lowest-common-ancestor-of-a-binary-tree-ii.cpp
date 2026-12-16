static bool pathToVal(TreeNode* node, int target, vector<int>& path) {
    if (node == nullptr) return false;
    path.push_back(node->val);
    if (node->val == target) return true;
    if (pathToVal(node->left, target, path) || pathToVal(node->right, target, path)) return true;
    path.pop_back();
    return false;
}

optional<int> solve(TreeNode* root, int p, int q) {
    vector<int> pathP, pathQ;
    bool foundP = pathToVal(root, p, pathP);
    bool foundQ = pathToVal(root, q, pathQ);
    if (!foundP || !foundQ) return nullopt;
    size_t i = 0;
    while (i + 1 < pathP.size() && i + 1 < pathQ.size() && pathP[i + 1] == pathQ[i + 1]) i++;
    return pathP[i];
}
