int solve(vector<string>& wordsDict, string& word1, string& word2) {
    int p1 = -1, p2 = -1, best = wordsDict.size();
    for (int i = 0; i < (int)wordsDict.size(); i++) {
        if (wordsDict[i] == word1) p1 = i;
        else if (wordsDict[i] == word2) p2 = i;
        if (p1 != -1 && p2 != -1) best = min(best, abs(p1 - p2));
    }
    return best;
}
