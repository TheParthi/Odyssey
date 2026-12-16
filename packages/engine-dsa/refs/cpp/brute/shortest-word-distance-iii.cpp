int solve(vector<string>& wordsDict, string& word1, string& word2) {
    int n = wordsDict.size(), best = n;
    for (int i = 0; i < n; i++)
        for (int j = 0; j < n; j++)
            if (i != j && wordsDict[i] == word1 && wordsDict[j] == word2) best = min(best, abs(i - j));
    return best;
}
