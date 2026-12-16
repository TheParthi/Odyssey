int solve(vector<string>& wordsDict, string& word1, string& word2) {
    bool same = word1 == word2;
    int last1 = -1, last2 = -1, best = wordsDict.size();
    for (int i = 0; i < (int)wordsDict.size(); i++) {
        const string& w = wordsDict[i];
        if (same && w == word1) {
            if (last1 != -1) best = min(best, i - last1);
            last1 = i;
        } else if (w == word1) {
            last1 = i;
            if (last2 != -1) best = min(best, i - last2);
        } else if (w == word2) {
            last2 = i;
            if (last1 != -1) best = min(best, i - last1);
        }
    }
    return best;
}
