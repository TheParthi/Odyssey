int solve(vector<int>& technique1, vector<int>& technique2, int k) {
    int n = technique1.size();
    long long total = 0;
    vector<int> gain(n);
    for (int i = 0; i < n; i++) {
        total += technique2[i];
        gain[i] = technique1[i] - technique2[i];
    }
    sort(gain.begin(), gain.end(), greater<int>());
    for (int r = 0; r < n; r++) if (r < k || gain[r] > 0) total += gain[r];
    return (int)total;
}
