static void btp(TreeNode* n, const string& pre, vector<string>& out) {
    if (!n) return;
    string s = pre.empty() ? to_string(n->val) : pre + "->" + to_string(n->val);
    if (!n->left && !n->right) { out.push_back(s); return; }
    btp(n->left, s, out); btp(n->right, s, out);
}
vector<string> solve(TreeNode* root) { vector<string> out; btp(root, "", out); return out; }
