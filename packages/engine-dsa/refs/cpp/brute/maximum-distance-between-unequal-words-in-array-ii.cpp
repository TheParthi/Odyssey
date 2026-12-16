int solve(vector<string>& words) {
    int best = 0, n = words.size();
    for (int i = 0; i < n; i++)
        for (int j = i + 1; j < n; j++)
            if (words[i] != words[j] && j - i + 1 > best) best = j - i + 1;
    return best;
}
