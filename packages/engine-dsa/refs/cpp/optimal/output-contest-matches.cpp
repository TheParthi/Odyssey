string solve(int n) {
    vector<string> teams(n);
    for (int t = 1; t <= n; t++) teams[t - 1] = to_string(t);
    for (int size = n; size > 1; size /= 2)
        for (int i = 0; i < size / 2; i++) teams[i] = "(" + teams[i] + "," + teams[size - 1 - i] + ")";
    return teams[0];
}
