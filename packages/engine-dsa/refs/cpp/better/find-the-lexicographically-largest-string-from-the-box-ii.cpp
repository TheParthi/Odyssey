string solve(string& word, int numFriends) {
    if (numFriends == 1) return word;
    int n = word.size();
    int len = n - numFriends + 1;
    string best = "";
    for (int i = 0; i < n; i++) {
        string cand = word.substr(i, len);
        if (cand > best) best = cand;
    }
    return best;
}
