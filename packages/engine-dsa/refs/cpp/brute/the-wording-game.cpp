static bool winsWGB(vector<string>* lists[2], const string& word, int player) {
    for (const string& w : *lists[player]) {
        if (w > word && (w[0] == word[0] || w[0] == word[0] + 1)) {
            if (!winsWGB(lists, w, 1 - player)) return true;
        }
    }
    return false;
}

bool solve(vector<string>& a, vector<string>& b) {
    vector<string>* lists[2] = {&a, &b};
    return !winsWGB(lists, a[0], 1);
}
