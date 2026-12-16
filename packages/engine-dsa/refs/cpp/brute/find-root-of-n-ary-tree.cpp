int solve(vector<Row>& rows) {
    int root = -1;
    for (size_t i = 0; i < rows.size(); i++) {
        bool found = false;
        for (size_t j = 0; j < rows.size(); j++) {
            for (int k : rows[j].kids) {
                if (k == rows[i].val) found = true;
            }
        }
        if (!found) root = rows[i].val;
    }
    return root;
}
