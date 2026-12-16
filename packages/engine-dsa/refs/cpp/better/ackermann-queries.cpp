map<pair<int, int>, int> ackMemo;

int ack(int m, int n) {
    auto key = make_pair(m, n);
    auto it = ackMemo.find(key);
    if (it != ackMemo.end()) return it->second;
    int value = n + 1;
    if (m > 0 && n == 0) value = ack(m - 1, 1);
    else if (m > 0) value = ack(m - 1, ack(m, n - 1));
    ackMemo[key] = value;
    return value;
}

vector<int> solve(vector<vector<int>>& queries) {
    ackMemo.clear();
    vector<int> out;
    for (auto& q : queries) out.push_back(ack(q[0], q[1]));
    return out;
}
