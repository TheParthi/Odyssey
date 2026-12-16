int solve(TreeNode* tree) {
    int best = 0;
    vector<TreeNode*> row{tree};
    while (true) {
        int first = -1, last = -1;
        for (int i = 0; i < (int)row.size(); i++) {
            if (row[i]) {
                if (first < 0) first = i;
                last = i;
            }
        }
        if (first < 0) break;
        best = max(best, last - first + 1);
        vector<TreeNode*> next;
        next.reserve(row.size() * 2);
        for (TreeNode* n : row) {
            next.push_back(n ? n->left : nullptr);
            next.push_back(n ? n->right : nullptr);
        }
        row = next;
    }
    return best;
}
