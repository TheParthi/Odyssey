vector<double> solve(int size, vector<int>& stream) {
    vector<int> seen;
    vector<double> out;
    for (int val : stream) {
        seen.push_back(val);
        int from = max(0, (int)seen.size() - size);
        double sum = 0;
        for (int j = from; j < (int)seen.size(); j++) sum += seen[j];
        out.push_back(sum / (double)((int)seen.size() - from));
    }
    return out;
}
