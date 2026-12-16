int solve(vector<int>& a, vector<int>& b, int k) {
    size_t i = 0, j = 0;
    int value = -1;
    for (int count = 0; count < k; count++) {
        if (j >= b.size() || (i < a.size() && a[i] <= b[j])) value = a[i++];
        else value = b[j++];
    }
    return value;
}
