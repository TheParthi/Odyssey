int countFrom(vector<int>& values, int at) {
    if (at >= (int)values.size()) return 0;
    return 1 + countFrom(values, at + 1);
}

int solve(vector<int>& values) {
    return countFrom(values, 0);
}
