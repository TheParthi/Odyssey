int solve(vector<int>& applicants, vector<int>& apartments, int k) {
    vector<int> a = applicants, b = apartments;
    sort(a.begin(), a.end());
    sort(b.begin(), b.end());
    size_t i = 0, j = 0;
    int matched = 0;
    while (i < a.size() && j < b.size()) {
        if ((long long)b[j] < (long long)a[i] - k) j++;
        else if ((long long)b[j] > (long long)a[i] + k) i++;
        else { matched++; i++; j++; }
    }
    return matched;
}
