int solve(vector<string>& wordsDict, string& word1, string& word2) {
    int n = (int)wordsDict.size();
    int best = n;
    for (int i = 0; i < n; i++) {
        if (wordsDict[i] == word1) {
            for (int j = 0; j < n; j++) {
                if (wordsDict[j] == word2) best = min(best, abs(i - j));
            }
        }
    }
    return best;
}
