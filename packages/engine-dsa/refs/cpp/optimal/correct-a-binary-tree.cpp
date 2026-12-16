static TreeNode* fixTree(TreeNode* node, unordered_set<TreeNode*>& seen) {
    if (node == nullptr) return nullptr;
    if (node->right != nullptr && seen.count(node->right)) return nullptr;
    seen.insert(node);
    node->right = fixTree(node->right, seen);
    node->left = fixTree(node->left, seen);
    return node;
}

TreeNode* solve(TreeNode* root) {
    unordered_set<TreeNode*> seen;
    return fixTree(root, seen);
}
