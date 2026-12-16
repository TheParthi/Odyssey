vector<int> solve(vector<int>& values) {
    int n = 0;
    while (n < (int)values.size()) n++;
    vector<int> printed;
    for (int k = n - 1; k >= 0; k--) {
        int steps = 0;
        int at = 0;
        while (steps < k) {
            at++;
            steps++;
        }
        printed.push_back(values[at]);
    }
    return printed;
}
