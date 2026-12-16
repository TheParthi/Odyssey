int solve(vector<string>& words) {
    int n = words.size();
    vector<int> masks(n, 0);
    for (int i = 0; i < n; i++) for (char ch : words[i]) masks[i] |= 1 << (ch - 'a');
    int best = 0;
    for (int i = 0; i < n; i++)
        for (int j = i + 1; j < n; j++)
            if ((masks[i] & masks[j]) == 0) best = max(best, (int)(words[i].size() * words[j].size()));
    return best;
}
