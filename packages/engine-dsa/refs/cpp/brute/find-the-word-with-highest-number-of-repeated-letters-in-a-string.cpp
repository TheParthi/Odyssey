string solve(string& s) {
    vector<string> words;
    string cur;
    for (char ch : s) {
        if (ch == ' ') {
            words.push_back(cur);
            cur.clear();
        } else {
            cur += ch;
        }
    }
    words.push_back(cur);
    string best = "-1";
    int bestScore = 0;
    for (const string& word : words) {
        int score = 0;
        int len = word.size();
        for (int a = 0; a < len; a++) {
            if ((int)word.find(word[a]) == a) {
                int count = 0;
                for (int b = 0; b < len; b++) {
                    if (word[b] == word[a]) {
                        count++;
                    }
                }
                if (count >= 2) {
                    score++;
                }
            }
        }
        if (score > bestScore) {
            bestScore = score;
            best = word;
        }
    }
    return best;
}
