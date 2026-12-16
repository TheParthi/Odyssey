vector<int> solve(vector<int>& values) {
    int n = values.size();
    vector<int> out;
    for (int i = 0; i < n; i++) {
        bool seen = false;
        for (int p = 0; p < i; p++) {
            if (values[p] == values[i]) seen = true;
        }
        if (!seen) {
            int count = 0;
            for (int q = i; q < n; q++) {
                if (values[q] == values[i]) count++;
            }
            out.push_back(count);
        }
    }
    return out;
}
