vector<int> solve(vector<int>& temperatures) {
    int n = temperatures.size();
    vector<int> wait(n, 0);
    for (int i = 0; i < n; i++) {
        for (int j = i + 1; j < n; j++) {
            if (temperatures[j] > temperatures[i]) { wait[i] = j - i; break; }
        }
    }
    return wait;
}
