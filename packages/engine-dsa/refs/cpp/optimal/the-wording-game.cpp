bool solve(vector<string>& a, vector<string>& b) {
    vector<string>* lists[2] = {&a, &b};
    int pos[2] = {1, 0};
    int turn = 1;
    string last = a[0];
    while (pos[turn] < (int)lists[turn]->size()) {
        const string& w = (*lists[turn])[pos[turn]++];
        if (w > last && (w[0] == last[0] || w[0] == last[0] + 1)) {
            last = w;
            turn = 1 - turn;
        }
    }
    return turn == 1;
}
