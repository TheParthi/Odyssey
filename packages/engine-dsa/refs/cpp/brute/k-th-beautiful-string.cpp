string solve(int n, int k) {
    vector<string> all;
    for (int i = 0; i < n; i++)
        for (int j = i + 1; j < n; j++) {
            string chars(n, 'a');
            chars[i] = 'b';
            chars[j] = 'b';
            all.push_back(chars);
        }
    sort(all.begin(), all.end());
    return all[k - 1];
}
