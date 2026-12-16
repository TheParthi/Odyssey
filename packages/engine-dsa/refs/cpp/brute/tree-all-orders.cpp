static void preT(TreeNode* n, vector<int>& o) { if (!n) return; o.push_back(n->val); preT(n->left, o); preT(n->right, o); }
static void inT(TreeNode* n, vector<int>& o) { if (!n) return; inT(n->left, o); o.push_back(n->val); inT(n->right, o); }
static void postT(TreeNode* n, vector<int>& o) { if (!n) return; postT(n->left, o); postT(n->right, o); o.push_back(n->val); }

vector<vector<int>> solve(TreeNode* tree) {
    vector<int> pre, ino, post;
    preT(tree, pre);
    inT(tree, ino);
    postT(tree, post);
    return {ino, pre, post};
}
