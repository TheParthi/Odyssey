class WordDistance {
    const vector<string>& words;
public:
    WordDistance(const vector<string>& wordsDict) : words(wordsDict) {}
    int shortest(const string& word1, const string& word2) {
        int best = INT_MAX;
        int n = words.size();
        for (int i = 0; i < n; i++) {
            for (int j = 0; j < n; j++) {
                if (words[i] == word1 && words[j] == word2) {
                    best = min(best, abs(i - j));
                }
            }
        }
        return best;
    }
};

vector<int> solve(vector<string>& wordsDict, vector<vector<string>>& queries) {
    WordDistance wd(wordsDict);
    vector<int> out;
    for (auto& q : queries) {
        out.push_back(wd.shortest(q[0], q[1]));
    }
    return out;
}
