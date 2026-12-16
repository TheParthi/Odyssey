int solve(vector<Row>& rows) {
    unordered_set<int> isChild;
    for (auto& row : rows) {
        for (int k : row.kids) isChild.insert(k);
    }
    int root = -1;
    for (auto& row : rows) {
        if (!isChild.count(row.val)) root = row.val;
    }
    return root;
}
