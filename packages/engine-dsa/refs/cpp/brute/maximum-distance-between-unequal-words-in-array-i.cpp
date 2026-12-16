int solve(vector<string>& words) {
    int best = 0;
    for (int i = 0; i < (int)words.size(); i++)
        for (int j = i + 1; j < (int)words.size(); j++)
            if (words[i] != words[j]) best = max(best, j - i + 1);
    return best;
}
