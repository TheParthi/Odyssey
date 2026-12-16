vector<double> solve(vector<Op>& ops) {
    vector<int> sorted;
    vector<double> out;
    for (auto& op : ops) {
        if (op.type == "add") {
            int v = op.value.value_or(0);
            size_t i = 0;
            while (i < sorted.size() && sorted[i] < v) i++;
            sorted.insert(sorted.begin() + i, v);
        } else {
            int n = sorted.size(), mid = n >> 1;
            out.push_back(n % 2 == 1 ? (double)sorted[mid] : ((double)sorted[mid - 1] + sorted[mid]) / 2);
        }
    }
    return out;
}
