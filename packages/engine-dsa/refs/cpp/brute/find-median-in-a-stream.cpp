vector<double> solve(vector<int>& arr) {
    vector<int> sorted;
    vector<double> medians;
    for (int x : arr) {
        size_t pos = sorted.size();
        while (pos > 0 && sorted[pos - 1] > x) pos--;
        sorted.insert(sorted.begin() + pos, x);
        size_t m = sorted.size();
        if (m % 2 == 1) medians.push_back(sorted[(m - 1) / 2]);
        else medians.push_back(((long long)sorted[m / 2 - 1] + sorted[m / 2]) / 2.0);
    }
    return medians;
}
