int ack(int m, int n) {
    if (m == 0) return n + 1;
    if (n == 0) return ack(m - 1, 1);
    return ack(m - 1, ack(m, n - 1));
}

vector<int> solve(vector<vector<int>>& queries) {
    vector<int> out;
    for (auto& q : queries) out.push_back(ack(q[0], q[1]));
    return out;
}
