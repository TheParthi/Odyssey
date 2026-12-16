static TreeNode* buildRange(const string& s, int lo, int hi) {
    if (lo == hi) return new TreeNode(string(1, s[lo]));
    int depth = 0;
    int cut = -1;
    for (int k = lo; k <= hi; k++) {
        char c = s[k];
        if (c == '(') depth++;
        else if (c == ')') depth--;
        else if (depth == 0 && (c == '+' || c == '-')) cut = k;
        else if (depth == 0 && (c == '*' || c == '/') && (cut == -1 || s[cut] == '*' || s[cut] == '/')) cut = k;
    }
    if (cut == -1) return buildRange(s, lo + 1, hi - 1);
    TreeNode* t = new TreeNode(string(1, s[cut]));
    t->left = buildRange(s, lo, cut - 1);
    t->right = buildRange(s, cut + 1, hi);
    return t;
}

TreeNode* solve(string& s) {
    if (s.empty()) return nullptr;
    return buildRange(s, 0, (int)s.size() - 1);
}
