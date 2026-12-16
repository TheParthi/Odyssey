int solve(vector<Row>& rows) {
    int total = 0;
    for (auto& r : rows) {
        total += r.val;
        for (int k : r.kids) total -= k;
    }
    return total;
}
