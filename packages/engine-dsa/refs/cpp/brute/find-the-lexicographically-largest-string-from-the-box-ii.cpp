static void cutBox(const string& word, int start, int left, string& best) {
    int n = word.size();
    if (left == 1) {
        string last = word.substr(start);
        if (last > best) best = last;
        return;
    }
    for (int end = start + 1; end <= n - left + 1; end++) {
        string piece = word.substr(start, end - start);
        if (piece > best) best = piece;
        cutBox(word, end, left - 1, best);
    }
}

string solve(string& word, int numFriends) {
    string best = "";
    cutBox(word, 0, numFriends, best);
    return best;
}
