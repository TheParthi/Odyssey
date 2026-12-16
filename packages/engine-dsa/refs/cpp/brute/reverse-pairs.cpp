int solve(vector<int>& a) {
    long long count = 0;
    int n = a.size();
    for (int i = 0; i < n; i++)
        for (int j = i + 1; j < n; j++)
            if ((long long) a[i] > 2LL * a[j]) count++;
    return (int)count;
}
