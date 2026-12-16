static void walkExpr(TreeNode* node, int sign, int* count) {
    if (node->val == "+") { walkExpr(node->left, sign, count); walkExpr(node->right, sign, count); }
    else count[node->val[0] - 'a'] += sign;
}

bool solve(TreeNode* root1, TreeNode* root2) {
    int count[26] = {0};
    walkExpr(root1, 1, count);
    walkExpr(root2, -1, count);
    for (int k = 0; k < 26; k++) if (count[k] != 0) return false;
    return true;
}
