static int btcGo(TreeNode* n, int& cams) {
    if (!n) return 2;
    int l = btcGo(n->left, cams), r = btcGo(n->right, cams);
    if (l == 0 || r == 0) { cams++; return 1; }
    return (l == 1 || r == 1) ? 2 : 0;
}
int solve(TreeNode* root) { int cams = 0; return btcGo(root, cams) == 0 ? cams + 1 : cams; }
