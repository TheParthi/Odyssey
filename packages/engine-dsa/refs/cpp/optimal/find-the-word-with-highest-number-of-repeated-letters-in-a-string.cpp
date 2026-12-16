string solve(string& s) {
    string best = "-1";
    int bestScore = 0;
    size_t start = 0;
    while (true) {
        size_t sp = s.find(' ', start);
        string word = s.substr(start, sp == string::npos ? string::npos : sp - start);
        int seen[256] = {0};
        int score = 0;
        for (unsigned char c : word) if (++seen[c] == 2) score++;
        if (score > bestScore) {
            bestScore = score;
            best = word;
        }
        if (sp == string::npos) break;
        start = sp + 1;
    }
    return best;
}
